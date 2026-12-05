import copy
import subprocess
import unittest
from unittest.mock import Mock, patch

import update_meta


class UpdateMetaTest(unittest.TestCase):
    def setUp(self):
        dictionary = update_meta.read_json(update_meta.ROOT / "data/master_dictionary.json")
        self.schema = update_meta.response_schema(dictionary)
        self.url = "https://www.youtube.com/watch?v=video"
        self.source = {
            "url": self.url, "region": "VN", "status": "transcript",
            "content": "Tiêu đề bài hướng dẫn", "transcript": "Lời nói thực tế của tuyển thủ",
        }
        self.evidence = {"source_url": self.url, "quote": "Lời nói thực tế của tuyển thủ"}
        self.guide = {
            "hero_id": "airi", "lane": "top", "tier": "S", "trending_region": ["VN"],
            "builds": {"standard": {"items": [item["id"] for item in dictionary["items"][:6]],
                                    "emblem": "Ma tính"}, "situational": []},
            "spells": [{"spell_id": "toc-bien", "playstyle": "Chủ động", "when_to_pick": "Khi cần áp sát"}],
            "matchups": {"hard_counters": [], "favorable_against": [], "lane_guides": []},
            "pro_tips": [{"tip": "Giữ chiêu", "region": "VN", "evidence": self.evidence}],
            "evidence": [self.evidence],
        }

    def test_keeps_supported_rows_and_rejects_unknown_ids_in_nested_fields(self):
        invalid_spell = copy.deepcopy(self.guide)
        invalid_spell["spells"][0]["spell_id"] = "invented"
        invalid_item = copy.deepcopy(self.guide)
        invalid_item["builds"]["standard"]["items"][0] = "invented"
        invalid_matchup = copy.deepcopy(self.guide)
        invalid_matchup["matchups"]["hard_counters"] = ["invented"]
        self.assertEqual(update_meta.checked_heroes(
            {"heroes": [invalid_spell, invalid_item, invalid_matchup, self.guide]},
            self.schema, [self.source],
        ), [self.guide])

    def test_rejects_markdown_and_metadata_cited_as_transcript(self):
        markdown = copy.deepcopy(self.guide)
        markdown["pro_tips"][0]["tip"] = "**bold**"
        metadata = copy.deepcopy(self.guide)
        metadata["pro_tips"][0]["evidence"]["quote"] = self.source["content"]
        self.assertEqual(update_meta.checked_heroes(
            {"heroes": [metadata, markdown]}, self.schema, [self.source],
        ), [])

    @patch.object(update_meta, "fetch_caption")
    @patch.object(update_meta, "request")
    def test_video_uses_newest_publication_and_reports_missing_transcript(self, request, caption):
        request.return_value = b"""
        <feed xmlns="http://www.w3.org/2005/Atom" xmlns:yt="http://www.youtube.com/xml/schemas/2015">
            <entry><yt:videoId>old00000000</yt:videoId><published>2026-01-01</published></entry>
            <entry><yt:videoId>new00000000</yt:videoId><published>2026-01-02</published>
              <title>New title</title></entry>
        </feed>"""
        caption.side_effect = subprocess.TimeoutExpired("yt-dlp", 45)
        source = update_meta.video_source("VN", {
            "name": "Channel", "channel_id": "test", "channel_url": self.url,
        })
        self.assertEqual(source["url"], "https://www.youtube.com/watch?v=new00000000")
        self.assertEqual(source["status"], "metadata_only")
        self.assertEqual(source["error"], "TimeoutExpired")
        self.assertEqual(source["content"], "New title")

    def test_vtt_extracts_text_without_cue_headers_or_duplicates(self):
        self.assertEqual(update_meta.vtt_text(
            "WEBVTT\n\n00:00.000 --> 00:01.000 align:start\n<c>Tướng &amp; đồ</c>\n\n"
            "00:01.000 --> 00:02.000\nTướng &amp; đồ\nHướng dẫn\n"
        ), "Tướng & đồ Hướng dẫn")

    def test_schema_candidates_are_dictionary_ids_mentioned_in_sources(self):
        dictionary = update_meta.read_json(update_meta.ROOT / "data/master_dictionary.json")
        candidates = update_meta.evidence_dictionary(dictionary, [
            {"content": "AIRIS không khớp; 愛里 có nhắc đến.", "transcript": "Dùng Đao truy hồn"},
        ])
        self.assertEqual([entry["id"] for entry in candidates["heroes"]], ["airi"])
        self.assertIn("dao-truy-hon", {entry["id"] for entry in candidates["items"]})
        self.assertEqual(candidates["spells"], dictionary["spells"])

    def test_batched_enrichment_preserves_sources_and_rejects_unknown_ids(self):
        from guide_sources import empty_hero

        dictionary = update_meta.read_json(update_meta.ROOT / "data/master_dictionary.json")
        hero = empty_hero("airi", "top")
        hero["tier"] = "S"
        hero["provenance"] = {"tier": "source"}
        schema = update_meta.batch_schema([hero], dictionary)
        row = {"hero_id": "airi", "tier": "A", "items": [], "swap": [],
               "spells": ["toc-bien"], "hard_counters": ["invalid-id"], "matchups": [],
               "lane_tips": ["Giữ chiêu để rút lui."], "advanced_tip": "Đợi đối thủ dùng chiêu."}
        context = {"airi": [{"text": "Lời khuyên có căn cứ"}]}
        lanes = {"airi": "top"}
        self.assertEqual(update_meta.apply_enrichment([hero], {"heroes": [row]}, schema, context, lanes), set())
        row["hard_counters"] = []
        self.assertEqual(update_meta.apply_enrichment([hero], {"heroes": [row]}, schema, context, lanes), {"airi"})
        self.assertEqual((hero["tier"], hero["provenance"]["tier"]), ("S", "source"))
        self.assertEqual(hero["provenance"]["lane_tips"], "ai")
        self.assertEqual(hero["spells"][0]["spell_id"], "toc-bien")

    def test_region_catalog_links_are_not_independent_rankings(self):
        dictionary = update_meta.read_json(update_meta.ROOT / "data/master_dictionary.json")
        hero = {"hero_id": "airi"}
        update_meta.assign_regions([hero], dictionary)
        self.assertEqual(set(hero["regions"]), {"VN", "TH", "TW"})
        self.assertTrue(all(region["coverage"] == "source" for region in hero["regions"].values()))
        self.assertNotIn("tier", hero)

    @patch.object(update_meta, "sleep")
    def test_overload_uses_fallback_after_backoff(self, pause):
        models = Mock()
        models.generate_content.side_effect = [
            update_meta.errors.ServerError(503, {"error": {"message": "overloaded"}}),
            "response",
        ]
        self.assertEqual(update_meta.generate_with_fallback(models, "sources", "schema"),
                         (update_meta.FALLBACK_MODEL, "response"))
        self.assertEqual([call.kwargs["model"] for call in models.generate_content.call_args_list],
                         [update_meta.MODEL, update_meta.FALLBACK_MODEL])
        pause.assert_called_once_with(2)
