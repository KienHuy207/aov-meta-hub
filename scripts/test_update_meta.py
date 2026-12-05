import copy
import subprocess
import unittest
from unittest.mock import Mock, patch

import update_meta


class UpdateMetaTest(unittest.TestCase):
    def test_esports_snapshot_keeps_unknown_fields_null(self):
        from pathlib import Path

        snapshot = update_meta.read_json(Path(__file__).resolve().parents[1] / "data/meta_latest.json")
        expected = update_meta.empty_esports_stats()
        self.assertTrue({"pick_rate", "ban_rate", "win_rate", "pro_presence",
                         "recent_tournaments", "pro_builds"}.issubset(expected))
        self.assertTrue(all(value is None for value in expected.values()))
        self.assertIn("esports_tournaments", snapshot)
        for hero in snapshot["heroes"]:
            self.assertEqual(set(hero["esports_stats"]), set(expected))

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

    def test_batched_synthesis_preserves_sources_and_rejects_unknown_ids(self):
        from guide_sources import empty_hero
        from jsonschema import ValidationError

        hero = empty_hero("airi", "top")
        hero["tier"] = "S"
        hero["provenance"] = {"tier": "source"}
        hero["pro_tips"] = [{"tip": "Mẹo gốc", "evidence": self.evidence}]
        hero["field_evidence"]["pro_tips"] = [self.evidence]
        schema = update_meta.batch_schema([hero])
        row = {"hero_id": "invalid-id", "tip": "Giữ chiêu để rút lui.", "refs": [1]}
        idea = {"hero_id": "airi", "region": "TH", "idea": "Đợi đối thủ dùng chiêu.",
                "counter": "Giữ khống chế.", "refs": [1]}
        context = {"airi": {"sources": [{**self.evidence, "region": "VN",
                                       "recent_at": "2026-12-01T00:00:00+00:00"}]}}
        ideas = {}
        with self.assertRaises(ValidationError):
            update_meta.apply_synthesis([hero], {"tips": [row], "ideas": [idea]}, schema, context, ideas)
        row["hero_id"] = "airi"
        self.assertEqual(update_meta.apply_synthesis(
            [hero], {"tips": [row], "ideas": [idea]}, schema, context, ideas), (1, True))
        self.assertFalse(ideas)
        idea["region"] = "VN"
        self.assertEqual(update_meta.apply_synthesis(
            [hero], {"tips": [row], "ideas": [idea]}, schema, context, ideas), (0, False))
        self.assertEqual((hero["tier"], hero["provenance"]["tier"]), ("S", "source"))
        self.assertEqual(hero["provenance"]["pro_tips"], "mixed")
        self.assertEqual(hero["pro_tips"][0]["tip"], "Mẹo gốc")
        self.assertEqual(hero["pro_tips"][1]["citations"], [self.evidence])
        self.assertEqual(ideas["VN", "airi", "top"]["citations"], [self.evidence])

    def test_rate_limit_uses_retry_info_and_detects_daily_quota(self):
        def quota(*details):
            return update_meta.errors.ClientError(429, {"error": {"details": list(details)}})

        self.assertEqual(update_meta.rate_limit(quota()), 35)
        self.assertEqual(update_meta.rate_limit(quota(
            {"@type": "type.googleapis.com/google.rpc.RetryInfo", "retryDelay": "41.5s"})), 42)
        self.assertIsNone(update_meta.rate_limit(quota({
            "@type": "type.googleapis.com/google.rpc.QuotaFailure",
            "violations": [{"quotaId": "GenerateRequestsPerDayPerProjectPerModel-FreeTier"}],
        })))

    @patch.object(update_meta, "sleep")
    @patch.object(update_meta, "generate_with_fallback")
    @patch.object(update_meta.genai, "Client")
    @patch.object(update_meta, "BATCH_SIZE", 1)
    def test_enrichment_retries_invalid_json_and_paces_batches(self, client, generate, pause):
        from datetime import datetime, timezone
        from guide_sources import empty_hero

        heroes = [empty_hero("airi", "top"), empty_hero("aja", "support")]
        dictionary = {"heroes": [{"id": hero, "name_vi": name} for hero, name in
                                 (("airi", "Airi"), ("aja", "Aja"))]}
        sources = [{"kind": "guide", "region": "VN", "url": f"https://example.com/{hero}",
                    "content": "Giữ kĩ năng cho giao tranh."} for hero in ("airi", "aja")]
        for hero in heroes:
            hero["provenance"] = {}
        generate.side_effect = [
            (update_meta.MODEL, Mock(text='{"tips":[', candidates=[Mock(finish_reason="MAX_TOKENS")])),
            (update_meta.MODEL, Mock(text='{"tips":[{"hero_id":"airi","tip":"Giữ chiêu","refs":[1]}],"ideas":[]}')),
            (update_meta.MODEL, Mock(text='{"tips":[{"hero_id":"aja","tip":"Giữ chiêu","refs":[1]}],"ideas":[]}')),
        ]
        self.assertEqual(update_meta.enrich_roster(
            "test", heroes, dictionary, sources, datetime.now(timezone.utc)), ([update_meta.MODEL], []))
        self.assertEqual([call.args for call in pause.call_args_list], [(35,), (35,)])
        self.assertEqual([len(hero["pro_tips"]) for hero in heroes], [1, 1])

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
