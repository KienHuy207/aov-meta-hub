"""Extract attributable facts directly from public AOV guides."""

import re
import unicodedata
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import urljoin, urlsplit

import requests
from bs4 import BeautifulSoup

TIER = "https://tierlq.com"
AOV = "https://aov-builds.com"
TH_TIER = "https://rovmeta.com"
AOV_SLUGS = {"flowborn-archer": "flowborn", "flowborn-mage": "flowborn-phep"}
LANES = {
    "top": ("ta-than", "top", r"top|tà thần|caesar"),
    "jungle": ("rung", "jg", r"rừng|jungle"),
    "mid": ("giua", "mid", r"mid|giữa"),
    "adc": ("rong", "ad", r"ad|adc|rồng|xạ thủ"),
    "support": ("tro-thu", "sp", r"sp|support|trợ thủ"),
}


def clean(value):
    return re.sub(r"###|\*\*|\|\s*:?-{3,}:?\s*\||```", "", " ".join(value.split()))


def words(node):
    return clean(node.get_text(" ", strip=True)) if node else ""


def canonical(text):
    return unicodedata.normalize("NFKC", text).casefold().replace("’", "'")


def lookup(records):
    names = {}
    for record in records:
        for value in (record["id"], record["name_vi"]):
            names.setdefault(canonical(value), set()).add(record["id"])
    return {name: next(iter(ids)) for name, ids in names.items() if len(ids) == 1}


def page(url, region, fetch, selector="main"):
    source = {"region": region, "kind": "guide", "url": url}
    try:
        soup = BeautifulSoup(fetch(url), "html.parser")
        content = soup.select_one(selector)
        if not words(content):
            raise ValueError("missing article")
        source.update(status="article", title=words(soup.select_one("h1")), content=words(content))
        for script in soup.select('script[type="application/ld+json"]'):
            if match := re.search(r'"dateModified"\s*:\s*"([^"]+)"', script.get_text()):
                source["modified_at"] = match.group(1)
                break
        return content, source
    except (requests.RequestException, ValueError) as exc:
        return None, dict(source, status="guide_unavailable", error=type(exc).__name__)


def ref(source, quote):
    return {"source_url": source["url"], "quote": quote}


def cite(hero, field, source, quote):
    if quote:
        evidence = ref(source, quote)
        group = hero["field_evidence"].setdefault(field, list())
        if evidence not in group:
            group.append(evidence)
        if evidence not in hero["evidence"]:
            hero["evidence"].append(evidence)


def linked_ids(node, selector, names):
    result = list()
    for link in node.select(selector):
        slug = urlsplit(link.get("href", "")).path.rstrip("/").split("/")[-1]
        result.append(names.get(canonical(slug)) or names.get(canonical(words(link))))
    return result
def ranking(lane, names, fetch):
    slug, suffix, _ = LANES[lane]
    index, source = page(f"{TIER}/duong/{slug}/", "VN", fetch)
    if index is None:
        return list(), source
    rows = list()
    for link in index.select('main a[href^="/tuong/"]') or index.select('a[href^="/tuong/"]'):
        path = urlsplit(link["href"]).path
        match = re.fullmatch(r"/tuong/([\w-]+)-" + suffix + r"/", path)
        quote = words(link.parent)
        rank = re.search(r"hạng (\d+)/", quote)
        if not match or not rank:
            continue
        hero_id = names.get(canonical(match.group(1))) or names.get(canonical(words(link)))
        if hero_id and hero_id not in {entry[0] for entry in rows}:
            rows.append((hero_id, int(rank.group(1)), urljoin(TIER, path), quote))
    return sorted(rows, key=lambda entry: entry[1]), source


def thai_tiers(records, fetch):
    article, source = page(f"{TH_TIER}/tier-list", "TH", fetch)
    if article is None:
        return {}, source
    aliases = {
        "flowborn": "flowborn-archer",
        "riktor": "richter",
        "lu-bu": "lu-bo",
        "diao-chan": "dieu-thuyen",
        "zanis": "trieu-van",
        "wukong": "ngo-khong",
        "jinnar": "jinna",
    }
    names = {record["id"].replace("-", ""): record["id"] for record in records}
    tiers = {}
    for label in article.select("span.font-display.font-black"):
        quote = words(label)
        if quote == "— S+ TIER —":
            tier = "S+"
        elif quote in {"S", "A", "B", "C"} and label.find_parent(class_="contents"):
            tier = quote
        else:
            continue
        for link in label.parent.parent.select('a[href^="/heroes/"]'):
            slug = link["href"].rstrip("/").split("/")[-1]
            if hero_id := aliases.get(slug) or names.get(slug.replace("-", "")):
                tiers[hero_id] = {
                    "tier": "B" if tier == "C" else tier,
                    "source_tier": tier,
                    "evidence": [ref(source, words(link)), ref(source, quote)],
                }
    return tiers, source


def empty_hero(hero_id, lane):
    return {
        "hero_id": hero_id,
        "lane": lane,
        "tier": None,
        "arcana": None,
        "trending_region": list(),
        "builds": {"standard": {"items": list(), "emblem": None}, "situational": list()},
        "spells": list(),
        "matchups": {"hard_counters": list(), "favorable_against": list(), "lane_guides": list()},
        "lane_tips": list(),
        "pro_tips": list(),
        "evidence": list(),
        "field_evidence": {},
    }


def add_ranked_build(hero, article, source, items, spells):
    standard = hero["builds"]["standard"]
    badge = article.select_one("h1 span")
    if match := re.fullmatch(r"tier (S\+|S|A|B|C|D)", words(badge)):
        hero["source_tier"] = match.group(1)
        hero["tier"] = "B" if match.group(1) in {"C", "D"} else match.group(1)
        cite(hero, "tier", source, words(article.select_one("main p.lead, p.lead")) or words(badge))
    ordered = article.select_one("ol.items")
    if ordered:
        build = linked_ids(ordered, "li a", items)
        if len(build) == 6 and all(build):
            standard["items"] = build
            cite(hero, "builds.standard.items", source, words(ordered))
    for paragraph in article.select("p"):
        quote = words(paragraph)
        if quote.startswith("Phù hiệu:"):
            standard["emblem"] = quote.split(":", 1)[1].strip() or None
            cite(hero, "builds.standard.emblem", source, quote)
        if quote.startswith("Phép bổ trợ:"):
            for spell_id in filter(None, linked_ids(paragraph, "a", spells)):
                hero["spells"].append({"spell_id": spell_id, "playstyle": None, "when_to_pick": None})
                cite(hero, "spells", source, quote)
def add_aov_build(hero, article, source, items, spells):
    standard = hero["builds"]["standard"]
    block_titles = article.select(".block > h2.block__title")
    for heading in block_titles:
        title = words(heading).casefold()
        position = re.search(r"\bđi (top|tà thần|caesar|rừng|jungle|mid|giữa|ad|adc|rồng|xạ thủ|sp|support|trợ thủ)\b", title)
        if position and not re.fullmatch(LANES[hero["lane"]][2], position.group(1)):
            continue
        block = heading.parent
        if title.startswith("lên đồ") and not standard["items"]:
            ordered = block.select_one(".items")
            if ordered:
                build = linked_ids(ordered, 'a[href*="/trang-bi/"]', items)
                if len(build) == 6 and all(build):
                    standard["items"] = build
                    cite(hero, "builds.standard.items", source, words(ordered))
        if title.startswith("phù hiệu") and not standard["emblem"]:
            if emblem := words(block.select_one(".block__content")):
                standard["emblem"] = emblem
                cite(hero, "builds.standard.emblem", source, emblem)
        if title.startswith("bảng ngọc") and not hero["arcana"]:
            if arcana := words(block.select_one(".block__content")):
                hero["arcana"] = arcana[:280]
                cite(hero, "arcana", source, arcana[:280])
        if title.startswith("phép phụ trợ"):
            for option in block.select(".block__options"):
                label = words(option.select_one(".accordion__title, h3"))
                for node in option.select(".spell__item"):
                    name = node.select_one(".name")
                    image = node.select_one("img[alt]")
                    spell_id = spells.get(canonical(words(name))) or (
                        spells.get(canonical(image["alt"])) if image else None
                    )
                    if not spell_id:
                        continue
                    existing = next((spell for spell in hero["spells"] if spell["spell_id"] == spell_id), None)
                    if existing is None:
                        existing = {"spell_id": spell_id, "playstyle": None, "when_to_pick": None}
                        hero["spells"].append(existing)
                    if label:
                        existing["playstyle"] = label
                    cite(hero, "spells", source, words(option))
        if title.startswith("lưu ý khi lên đồ"):
            for card in block.select(".aovb-note-card"):
                condition = words(card.select_one(".aovb-note-card__title"))
                reason = words(card.select_one(".aovb-note-card__text"))
                pair = linked_ids(card, '.aovb-note-card__items a[href*="/trang-bi/"]', items)
                if condition and reason and len(pair) == 2 and all(pair):
                    hero["builds"]["situational"].append({
                        "condition": condition,
                        "replace_item": pair[0],
                        "with_item": pair[1],
                        "reason": reason,
                    })
                    cite(hero, "builds.situational", source, words(card))
        if title.startswith("cách chơi"):
            stage = "Đầu trận: " if "đầu" in title else "Giữa trận: " if "giữa" in title else "Cuối trận: " if "cuối" in title else ""
            for paragraph in block.select(".block__content p")[:2]:
                if tip := words(paragraph):
                    formatted = f"{stage}{tip}" if stage and not tip.lower().startswith(stage.lower()) else tip
                    if len(hero["lane_tips"]) < 6:
                        hero["lane_tips"].append(formatted)
                        cite(hero, "lane_tips", source, tip)
        if title.startswith(("combo ", "cách dùng chiêu ", "mẹo chơi ")):
            for paragraph in block.select(".block__content p")[:3]:
                if tip := words(paragraph):
                    hero["pro_tips"].append({
                        "tip": tip,
                        "region": source["region"],
                        "evidence": ref(source, tip),
                    })
                    cite(hero, "pro_tips", source, tip)
def add_counters(hero, article, source, names):
    heading = next((h for h in article.select("h2") if words(h).casefold().startswith("tướng khắc chế")), None)
    if heading is not None:
        for card in heading.parent.select('a[href*="/tuong/"]'):
            enemy = names.get(canonical(words(card)))
            if enemy and enemy != hero["hero_id"] and enemy not in hero["matchups"]["hard_counters"]:
                hero["matchups"]["hard_counters"].append(enemy)
                cite(hero, "matchups.hard_counters", source, words(card))
    lane = next(
        (
            h
            for h in article.select("h2")
            if re.search(r"^cách khắc chế .+ khi (đi đường|solo 1vs1)$", words(h).casefold())
        ),
        None,
    )
    return [words(p) for p in lane.parent.select(".block__content > p")[:3] if words(p)] if lane else list()


def regional_stats(hero, record, fetch):
    url = record["sources"].get("lane", "")
    if not url.startswith("https://rovguide.com"):
        return list()
    page_body, source = page(url, "TH", fetch, ".hero-detail-ranked")
    if page_body:
        published = words(page_body.select_one(".hero-detail-cohort-ranks p span"))
        rates = [words(dd) for dd in page_body.select(".hero-detail-ranked-values dd")]
        if published and len(rates) == 3 and all(re.fullmatch(r"\d+(?:\.\d+)?%", rate) for rate in rates):
            hero["regional_stats"] = {"TH": dict(zip(("win", "pick", "ban"), rates))}
            cite(hero, "regional_stats", source, words(page_body.select_one("dl")))
            cite(hero, "regional_stats", source, published)
            if hero["tier"] is None:
                positions = {
                    "top": "เลนออฟเลน",
                    "jungle": "ป่า",
                    "mid": "เลนกลาง",
                    "adc": "เลนมังกร",
                    "support": "ซัพพอร์ต",
                }
                for entry in page_body.select(".hero-detail-cohort-ranks li"):
                    quote = words(entry)
                    match = re.fullmatch(
                        re.escape(positions[hero["lane"]]) + r": อันดับ (\d+) จาก (\d+) ตามอัตราชนะ", quote
                    )
                    if match and int(match.group(2)) >= 10:
                        percentile = (int(match.group(1)) - 1) / int(match.group(2))
                        hero["tier"] = (
                            "S+"
                            if percentile < 0.05
                            else "S"
                            if percentile < 0.15
                            else "A"
                            if percentile < 0.40
                            else "B"
                        )
                        hero["tier_method"] = "th_win_rank"
                        cite(hero, "tier", source, quote)
                        cite(hero, "tier", source, published)
                        break
    return [source]


def load_hero(record, ranked, names, items, spells, fetch):
    hero_id = record["id"]
    lane, row, index = ranked or (record["lane"], None, None)
    hero = empty_hero(hero_id, lane)
    sources = list()
    if row:
        _, rank, url, quote = row
        hero["rank"] = rank
        hero["trending_region"] = ["VN"]
        for field in ("hero_id", "rank", "lane", "trending_region"):
            cite(hero, field, index, quote)
        article, tier_source = page(url, "VN", fetch)
        sources.append(tier_source)
        if article is not None:
            add_ranked_build(hero, article, tier_source, items, spells)
    else:
        url = record["sources"].get("lane") or TIER
        host = urlsplit(url).hostname
        region = "TH" if host in {"rovguide.com", "www.rov.in.th"} else "VN"
        quote = f"{hero_id} · {lane}"
        source = {
            "region": region,
            "kind": "dictionary",
            "status": "catalog",
            "url": f"data/master_dictionary.json#{hero_id}",
            "content": quote,
            "upstream_url": url,
        }
        sources.append(source)
        for field in ("hero_id", "lane"):
            cite(hero, field, source, quote)
    slug = AOV_SLUGS.get(hero_id, hero_id)
    guide, guide_source = page(f"{AOV}/tuong/{slug}/", "VN", fetch)
    if slug != hero_id:
        guide_source["hero_id"] = hero_id
    if guide is not None:
        add_aov_build(hero, guide, guide_source, items, spells)
        if not hero["trending_region"] and guide_source["title"] in guide_source["content"]:
            hero["trending_region"] = ["VN"]
            cite(hero, "trending_region", guide_source, guide_source["title"])
    elif not row and (official := record["sources"].get("name_vi")):
        _, profile = page(official, "VN", fetch, ".hero__skills")
        sources.append(dict(profile, hero_id=hero_id))
    sources.extend(regional_stats(hero, record, fetch))
    counters, counter_source = page(f"{AOV}/khac-che/{slug}/", "VN", fetch)
    if slug != hero_id:
        counter_source["hero_id"] = hero_id
    advice = add_counters(hero, counters, counter_source, names) if counters is not None else list()
    return hero, sources + [guide_source], counter_source, advice


def collect_guides(dictionary, fetch):
    names, items, spells = (lookup(dictionary[key]) for key in ("heroes", "items", "spells"))
    with ThreadPoolExecutor(max_workers=8) as pool:
        indexes = list(pool.map(lambda lane: ranking(lane, names, fetch), LANES))
        ranked = {}
        for lane, (rows, index) in zip(LANES, indexes):
            for row in rows:
                ranked.setdefault(row[0], list()).append((lane, row, index))

        def preferred(record):
            return min(
                ranked.get(record["id"], ()),
                key=lambda entry: (entry[0] != record["lane"], entry[1][1]),
                default=None,
            )

        futures = [
            pool.submit(load_hero, record, preferred(record), names, items, spells, fetch)
            for record in dictionary["heroes"]
        ]
        results = [job.result() for job in futures]
    for hero, _, _, _ in results:
        for enemy, _, source, advice in results:
            enemy_id = enemy["hero_id"]
            if hero["lane"] != enemy["lane"] or hero["hero_id"] == enemy_id:
                continue
            if hero["hero_id"] in enemy["matchups"]["hard_counters"]:
                hero["matchups"]["favorable_against"].append(enemy_id)
                for evidence in enemy["field_evidence"]["matchups.hard_counters"]:
                    if names.get(canonical(evidence["quote"])) == hero["hero_id"]:
                        cite(hero, "matchups.favorable_against", source, evidence["quote"])
            if advice and (
                enemy_id in hero["matchups"]["hard_counters"] or enemy_id in hero["matchups"]["favorable_against"]
            ):
                hero["matchups"]["lane_guides"].append({
                    "enemy_id": enemy_id,
                    "difficulty": None,
                    "laning_phase": advice,
                    "early_item_priority": list(),
                })
                for tip in advice:
                    cite(hero, "matchups.lane_guides", source, tip)
    sources = [index for _, index in indexes]
    sources.extend(source for _, group, counter, _ in results for source in (*group, counter))
    return [hero for hero, _, _, _ in results], sources
