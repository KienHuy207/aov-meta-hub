"""Extract attributable facts directly from public AOV guides."""

import re
import unicodedata
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import urljoin, urlsplit

import requests
from bs4 import BeautifulSoup

TIER = "https://tierlq.com"
AOV = "https://aov-builds.com"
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
        return content, source
    except (requests.RequestException, ValueError) as exc:
        return None, dict(source, status="guide_unavailable", error=type(exc).__name__)


def ref(source, quote):
    return {"source_url": source["url"], "quote": quote}


def cite(hero, field, source, quote):
    if quote:
        evidence = ref(source, quote)
        group = hero["field_evidence"].setdefault(field, [])
        if evidence not in group:
            group.append(evidence)
        if evidence not in hero["evidence"]:
            hero["evidence"].append(evidence)


def linked_ids(node, selector, names):
    result = []
    for link in node.select(selector):
        slug = urlsplit(link.get("href", "")).path.rstrip("/").split("/")[-1]
        result.append(names.get(canonical(slug)) or names.get(canonical(words(link))))
    return result


def ranking(lane, names, fetch):
    slug, suffix, _ = LANES[lane]
    index, source = page(f"{TIER}/duong/{slug}/", "VN", fetch)
    if index is None:
        return [], source
    rows = []
    for link in index.select('main a[href^="/tuong/"]') or index.select('a[href^="/tuong/"]'):
        path = urlsplit(link["href"]).path
        match = re.fullmatch(r"/tuong/([\w-]+)-" + suffix + r"/", path)
        quote = words(link.parent)
        rank = re.search(r"hạng (\d+)/", quote)
        if not match or not rank:
            continue
        hero_id = names.get(canonical(match[1])) or names.get(canonical(words(link)))
        if hero_id and hero_id not in {entry[0] for entry in rows}:
            rows.append((hero_id, int(rank[1]), urljoin(TIER, path), quote))
    return sorted(rows, key=lambda entry: entry[1])[:4], source


def empty_hero(hero_id, lane):
    return {
        "hero_id": hero_id, "lane": lane, "tier": None, "trending_region": [],
        "builds": {"standard": {"items": [], "emblem": None}, "situational": []},
        "spells": [], "matchups": {"hard_counters": [], "favorable_against": [], "lane_guides": []},
        "lane_tips": [], "pro_tips": [], "evidence": [], "field_evidence": {},
    }


def add_ranked_build(hero, article, source, items, spells):
    standard = hero["builds"]["standard"]
    badge = article.select_one("h1 span")
    if match := re.fullmatch(r"tier (S\+|S|A|B)", words(badge)):
        hero["tier"] = match[1]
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
        if position and not re.fullmatch(LANES[hero["lane"]][2], position[1]):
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
                        "condition": condition, "replace_item": pair[0], "with_item": pair[1], "reason": reason,
                    })
                    cite(hero, "builds.situational", source, words(card))
        if title.startswith("cách chơi") and "giai đoạn đầu" in title:
            for paragraph in block.select(".block__content p")[:3]:
                if tip := words(paragraph):
                    hero["lane_tips"].append(tip)
                    cite(hero, "lane_tips", source, tip)


def add_counters(hero, article, source, names):
    heading = next((h for h in article.select("h2") if words(h).casefold().startswith("tướng khắc chế")), None)
    if heading is not None:
        for card in heading.parent.select('a[href*="/tuong/"]'):
            enemy = names.get(canonical(words(card)))
            if enemy and enemy != hero["hero_id"] and enemy not in hero["matchups"]["hard_counters"]:
                hero["matchups"]["hard_counters"].append(enemy)
                cite(hero, "matchups.hard_counters", source, words(card))
    lane = next((h for h in article.select("h2") if re.search(
        r"^cách khắc chế .+ khi (đi đường|solo 1vs1)$", words(h).casefold()
    )), None)
    return [words(p) for p in lane.parent.select(".block__content > p")[:3] if words(p)] if lane else []


def regional_stats(hero, record, fetch):
    url = record["sources"].get("lane", "")
    if not url.startswith("https://rovguide.com/th/heroes/"):
        return []
    page_body, source = page(url, "TH", fetch, ".hero-detail-ranked")
    if page_body:
        published = words(page_body.select_one(".hero-detail-cohort-ranks p span"))
        rates = [words(dd) for dd in page_body.select(".hero-detail-ranked-values dd")]
        if published and len(rates) == 3 and all(re.fullmatch(r"\d+(?:\.\d+)?%", rate) for rate in rates):
            hero["regional_stats"] = {"TH": dict(zip(("win", "pick", "ban"), rates))}
            cite(hero, "regional_stats", source, words(page_body.select_one("dl")))
            cite(hero, "regional_stats", source, published)
    return [source]


def load_hero(lane, row, index, names, items, spells, fetch):
    hero_id, rank, url, quote = row
    hero = empty_hero(hero_id, lane)
    hero["rank"] = rank
    hero["trending_region"] = ["VN"]
    for field in ("hero_id", "rank", "lane", "trending_region"):
        cite(hero, field, index, quote)
    article, tier_source = page(url, "VN", fetch)
    if article is not None:
        add_ranked_build(hero, article, tier_source, items, spells)
    guide, guide_source = page(f"{AOV}/tuong/{hero_id}/", "VN", fetch)
    if guide is not None:
        add_aov_build(hero, guide, guide_source, items, spells)
    counters, counter_source = page(f"{AOV}/khac-che/{hero_id}/", "VN", fetch)
    advice = add_counters(hero, counters, counter_source, names) if counters is not None else []
    return hero, [tier_source, guide_source, counter_source], advice


def collect_guides(dictionary, fetch):
    names, items, spells = (lookup(dictionary[key]) for key in ("heroes", "items", "spells"))
    records = {hero["id"]: hero for hero in dictionary["heroes"]}
    with ThreadPoolExecutor(max_workers=8) as pool:
        indexes = list(pool.map(lambda lane: ranking(lane, names, fetch), LANES))
        futures = [pool.submit(load_hero, lane, row, index, names, items, spells, fetch)
                   for lane, (rows, index) in zip(LANES, indexes) for row in rows]
        results = [job.result() for job in futures]
        stats = list(pool.map(lambda hero: regional_stats(hero, records[hero["hero_id"]], fetch),
                              (hero for hero, _, _ in results)))
    for hero, _, _ in results:
        for enemy, (_, _, source), advice in results:
            enemy_id = enemy["hero_id"]
            if hero["lane"] != enemy["lane"] or hero["hero_id"] == enemy_id:
                continue
            if hero["hero_id"] in enemy["matchups"]["hard_counters"]:
                hero["matchups"]["favorable_against"].append(enemy_id)
                for evidence in enemy["field_evidence"]["matchups.hard_counters"]:
                    if names.get(canonical(evidence["quote"])) == hero["hero_id"]:
                        cite(hero, "matchups.favorable_against", source, evidence["quote"])
            if advice:
                hero["matchups"]["lane_guides"].append({
                    "enemy_id": enemy_id, "difficulty": None,
                    "laning_phase": advice, "early_item_priority": [],
                })
                for tip in advice:
                    cite(hero, "matchups.lane_guides", source, tip)
    sources = [index for _, index in indexes]
    sources.extend(source for _, group, _ in results for source in group)
    sources.extend(source for group in stats for source in group)
    return [hero for hero, _, _ in results], sources
