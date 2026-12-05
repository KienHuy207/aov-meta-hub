import unittest
from datetime import datetime, timezone

from bs4 import BeautifulSoup

import guide_sources as g
import update_meta


class GuideSourcesTest(unittest.TestCase):
    def test_thai_tier_source_preserves_original_tier_and_distinguishes_forms(self):
        html = """
          <main><div class="contents"><div><div>
            <span class="font-display font-black">C</span></div>
            <a href="/heroes/flowborn">Flowborn Carry</a>
          </div></div></main>
        """.encode()
        tiers, source = g.thai_tiers(
            [{"id": "flowborn-archer"}, {"id": "flowborn-mage"}], lambda _: html)
        self.assertEqual(set(tiers), {"flowborn-archer"})
        self.assertEqual(tiers["flowborn-archer"]["tier"], "B")
        self.assertEqual(tiers["flowborn-archer"]["source_tier"], "C")
        self.assertTrue(all(entry["quote"] in source["content"]
                            for entry in tiers["flowborn-archer"]["evidence"]))

    def test_trending_requires_a_fresh_explicit_off_lane_observation(self):
        dictionary = {"heroes": [{"id": "violet", "lane": "adc", "name_th": "Violet"}]}
        now = datetime(2026, 12, 5, 14, tzinfo=timezone.utc)
        source = {"region": "TH", "kind": "youtube", "title": "โชว์สเต็ป Violet ป่า",
                  "url": "https://www.youtube.com/watch?v=example", "published_at": "2026-12-05T12:00:00+00:00"}
        self.assertEqual(update_meta.recent_off_lane_picks(dictionary, [source], now)[0]["lane"], "jungle")
        source["published_at"] = "2026-12-02T12:00:00+00:00"
        self.assertEqual(update_meta.recent_off_lane_picks(dictionary, [source], now), [])

    def test_partial_row_keeps_the_rank_and_an_explicit_spell(self):
        dictionary = update_meta.read_json(update_meta.ROOT / "data/master_dictionary.json")
        index_html = '<main><ul><li><a href="/tuong/airi-top/">Airi</a> hạng 1/45</li></ul></main>'
        hero_html = '<main><h1>Airi <span>tier S</span></h1><p>Phép bổ trợ: <a href="/phep/#flicker">Tốc biến</a></p></main>'
        fetch = lambda url: ('<meta charset="utf-8">' + (
            index_html if "/duong/" in url else hero_html
        )).encode("utf8")
        names, items, spells = (g.lookup(dictionary[key]) for key in ("heroes", "items", "spells"))
        rows, index = g.ranking("top", names, fetch)
        record = next(record for record in dictionary["heroes"] if record["id"] == "airi")
        hero, sources, counter, _ = g.load_hero(record, ("top", rows[0], index), names, items, spells, fetch)
        self.assertEqual(hero["tier"], "S")
        self.assertEqual(hero["builds"]["standard"], {"items": [], "emblem": None})
        self.assertEqual(hero["spells"][0]["spell_id"], "toc-bien")
        update_meta.validate_snapshot([hero], dictionary, [index, *sources, counter])
        hero["field_evidence"].pop("spells")
        with self.assertRaisesRegex(ValueError, "missing source"):
            update_meta.validate_snapshot([hero], dictionary, [index, *sources, counter])

    def test_situational_item_pair_is_lane_specific(self):
        hero = g.empty_hero("airi", "top")
        html = BeautifulSoup("""
          <div class="block"><h2 class="block__title">Lưu ý khi lên đồ Airi đi top</h2>
          <div class="aovb-note-card"><div class="aovb-note-card__title">Gặp khống chế</div>
          <div class="aovb-note-card__items"><a href="/trang-bi/old/">Cũ</a>
          <a href="/trang-bi/new/">Mới</a></div>
          <div class="aovb-note-card__text">Đổi khi gặp nhiều khống chế.</div></div></div>
        """, "html.parser")
        g.add_aov_build(hero, html, {"url": "https://example.com/airi"},
                        {"old": "old", "new": "new"}, {})
        self.assertEqual(hero["builds"]["situational"][0]["with_item"], "new")
        self.assertEqual(hero["field_evidence"]["builds.situational"][0]["source_url"],
                         "https://example.com/airi")
