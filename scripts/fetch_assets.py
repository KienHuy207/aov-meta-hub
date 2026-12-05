"""Download the dictionary's icons and validate the self-hosted PNG catalog."""

import argparse
from concurrent.futures import ThreadPoolExecutor
from io import BytesIO
import json
from pathlib import Path
import re
from urllib.request import Request, urlopen

from PIL import Image, ImageDraw


ROOT = Path(__file__).resolve().parents[1]
GROUPS = ("heroes", "items", "spells")
MAX_DOWNLOAD = 5 * 1024 * 1024


def load_catalog(path):
    dictionary = json.loads(path.read_text(encoding="utf-8"))
    catalog = []
    for group in GROUPS:
        seen = set()
        if not dictionary[group]:
            raise ValueError(f"Empty dictionary group: {group}")
        for entry in dictionary[group]:
            key = entry["id"]
            if key in seen or not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", key):
                raise ValueError(f"Invalid or duplicate ID: {group}/{key}")
            seen.add(key)
            urls = entry["icon_urls"]
            if not isinstance(urls, list) or not all(
                isinstance(url, str) and url.startswith("https://") for url in urls
            ):
                raise ValueError(f"Invalid icon URLs for {group}/{key}")
            catalog.append((group, key, urls))
    return catalog


def download(url):
    request = Request(url, headers={"User-Agent": "AOV-Meta-Hub/1.0 (catalog icons)"})
    with urlopen(request, timeout=10) as response:
        content = response.read(MAX_DOWNLOAD + 1)
    if len(content) > MAX_DOWNLOAD:
        raise ValueError("Icon exceeds download limit")
    with Image.open(BytesIO(content)) as source:
        return source.convert("RGBA")


def placeholder(group, key):
    image = Image.new("RGB", (128, 128), "#232b3a")
    draw = ImageDraw.Draw(image)
    draw.rectangle((6, 6, 121, 121), outline="#8191a9", width=2)
    draw.text((64, 42), group.upper(), fill="white", anchor="mm")
    draw.text((64, 64), "NO ICON", fill="#ccd6e5", anchor="mm")
    draw.text((64, 86), key[:18], fill="#ccd6e5", anchor="mm")
    return image


def fetch_one(assets, entry):
    group, key, urls = entry
    path = assets / group / f"{key}.png"
    image = None
    source = None
    for url in urls:
        try:
            image = download(url)
        except (OSError, ValueError, Image.DecompressionBombError):
            continue
        source = url
        break
    if image is None:
        image = placeholder(group, key)
    with image:
        image.save(path, format="PNG", optimize=True)
    return {"path": f"{group}/{key}.png", "source_url": source, "placeholder": source is None}


def validate(assets, catalog, manifest):
    expected = {f"{group}/{key}.png": urls for group, key, urls in catalog}
    manifest_paths = [entry["path"] for entry in manifest]
    if len(manifest_paths) != len(expected) or set(manifest_paths) != expected.keys():
        raise ValueError("Manifest does not match dictionary IDs")
    for record in manifest:
        path = record["path"]
        url = record["source_url"]
        if record["placeholder"] is not (url is None) or (url is not None and url not in expected[path]):
            raise ValueError(f"Invalid manifest source: {path}")
        with Image.open(assets / path) as image:
            if image.format != "PNG":
                raise ValueError(f"Not a PNG: {path}")
            image.verify()
        with Image.open(assets / path) as image:
            image.load()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--verify-only", action="store_true", help="Check the existing catalog without network access")
    args = parser.parse_args()
    assets = ROOT / "public" / "assets"
    manifest_path = assets / "manifest.json"

    try:
        catalog = load_catalog(ROOT / "data" / "master_dictionary.json")
        if args.verify_only:
            manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
            validate(assets, catalog, manifest)
        else:
            for group in GROUPS:
                (assets / group).mkdir(parents=True, exist_ok=True)
            with ThreadPoolExecutor(max_workers=8) as executor:
                manifest = list(executor.map(lambda entry: fetch_one(assets, entry), catalog))
            validate(assets, catalog, manifest)
            manifest_path.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    except (OSError, ValueError, KeyError, TypeError) as error:
        print(json.dumps({"error": str(error)}))
        return 1

    placeholders = [entry["path"] for entry in manifest if entry["placeholder"]]
    print(json.dumps({
        "validated_pngs": len(manifest),
        "downloaded_icons": len(manifest) - len(placeholders),
        "placeholder_icons": len(placeholders),
        "placeholder_paths": placeholders,
    }))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
