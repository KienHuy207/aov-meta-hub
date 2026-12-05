from io import BytesIO
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

from PIL import Image

import fetch_assets


class AssetTests(unittest.TestCase):
    def test_fetch_tries_next_source_and_makes_placeholder_when_all_fail(self):
        image_bytes = BytesIO()
        with Image.new("RGB", (2, 2), "red") as image:
            image.save(image_bytes, format="JPEG")
        unavailable = "https://example.com/invalid"
        fallback = "https://example.com/valid"
        entries = [("heroes", "known", [unavailable, fallback]), ("heroes", "unknown", [unavailable])]

        def open_url(request, **_kwargs):
            return BytesIO(image_bytes.getvalue() if request.full_url == fallback else b"not an image")

        with TemporaryDirectory() as directory, patch.object(fetch_assets, "urlopen", side_effect=open_url):
            assets = Path(directory)
            (assets / "heroes").mkdir()
            manifest = [fetch_assets.fetch_one(assets, entry) for entry in entries]
            self.assertEqual(manifest[0], {
                "path": "heroes/known.png", "source_url": fallback, "placeholder": False,
            })
            self.assertEqual(manifest[1], {
                "path": "heroes/unknown.png", "source_url": None, "placeholder": True,
            })
            fetch_assets.validate(assets, entries, manifest)
            (assets / "heroes" / "known.png").write_bytes(b"broken")
            with self.assertRaises(OSError):
                fetch_assets.validate(assets, entries, manifest)

    def test_dictionary_required_ids_and_unverified_names(self):
        path = fetch_assets.ROOT / "data" / "master_dictionary.json"
        fetch_assets.load_catalog(path)
        dictionary = json.loads(path.read_text(encoding="utf-8"))
        self.assertEqual({spell["id"] for spell in dictionary["spells"]}, {
            "toc-bien", "boc-pha", "thanh-tay", "trung-tri", "cap-cuu", "gam-thet",
            "suy-nhuoc", "toc-hanh", "ngat-ngu", "dich-chuyen",
        })
        for group, ids in {
            "anti-heal": {"dao-truy-hon", "sach-truy-hon"},
            "attack-speed-reduction": {"khien-huyen-thoai", "khien-that-truyen"},
            "anti-burst": {"huan-chuong-troy", "giap-gaia"},
            "armor-pen": {"thuong-xuyen-pha", "kiem-muramasa"},
        }.items():
            self.assertEqual({
                item["id"] for item in dictionary["items"] if group in item.get("counter_groups", [])
            }, ids)
        for group in fetch_assets.GROUPS:
            for entry in dictionary[group]:
                missing = {field for field in ("name_vi", "name_th", "name_zh_tw") if entry[field] is None}
                self.assertEqual(missing, set(entry.get("unverified_fields", [])), entry["id"])
