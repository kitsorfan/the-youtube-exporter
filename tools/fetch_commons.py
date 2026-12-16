"""Download a Wikimedia Commons file into public/media/<channel>/ and record its license in
channels/<channel>/media.json.

    voice/.venv/Scripts/python tools/fetch_commons.py --channel=example "File:Some photo.jpg" some-photo.jpg [--width=1920] [--kind=map]

(voice/.venv/bin/python on macOS and Linux.) The file lands in public/media/example/some-photo.jpg; an
episode refers to it by its path under public/: "media/example/some-photo.jpg". `--kind` is shown in the
on-screen credit: photo (default), video, map, document or image.

Only free licenses are accepted: public domain, CC0, CC BY (any version). CC BY-SA and anything
else is refused, because share-alike would put conditions on the whole video. The credit line
(author + license) is shown on screen and listed in every description that uses the file.
"""

import json
import re
import sys
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
UA = "Mozilla/5.0 (compatible; media-fetch/1.0)"
API = "https://commons.wikimedia.org/w/api.php"
OK = re.compile(r"^(public domain|pd|cc0|cc by \d(\.\d)?|cc-by-\d(\.\d)?)", re.I)


def get(url: str) -> bytes:
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read()


def strip(html: object) -> str:
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", str(html or ""))).strip()


def main() -> None:
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    flags = dict(a[2:].split("=", 1) for a in sys.argv[1:] if a.startswith("--") and "=" in a)
    channel = flags.get("channel", "")
    if len(args) != 2 or not channel:
        raise SystemExit(__doc__)
    if not re.fullmatch(r"[a-z0-9][a-z0-9-]*", channel) or not (ROOT / "channels" / channel / "channel.json").exists():
        raise SystemExit(f"no channel '{channel}' (channels/<channel>/channel.json)")
    title, name = args
    if not title.startswith("File:"):
        title = "File:" + title
    name = name.replace("\\", "/")
    prefix = f"media/{channel}/"
    dest = name if name.startswith(prefix) else prefix + name.lstrip("/")
    width = int(flags.get("width", "1920"))
    q = urllib.parse.urlencode({"action": "query", "titles": title, "prop": "imageinfo", "iiprop": "url|size|extmetadata", "iiurlwidth": width, "format": "json"})
    page = next(iter(json.loads(get(f"{API}?{q}"))["query"]["pages"].values()))
    if "imageinfo" not in page:
        raise SystemExit(f"not found on Commons: {title}")
    ii = page["imageinfo"][0]
    meta = {k: strip(v.get("value", "")) for k, v in ii.get("extmetadata", {}).items()}
    lic = meta.get("LicenseShortName", "")
    if not OK.match(lic):
        raise SystemExit(f"refused: {title} is licensed '{lic}' (allowed: public domain, CC0, CC BY)")
    url = ii["thumburl"] if ii.get("width", 0) > width and ii.get("thumburl") else ii["url"]
    out = ROOT / "public" / dest
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_bytes(get(url))
    artist = meta.get("Artist", "") or "unknown"
    credits_file = ROOT / "channels" / channel / "media.json"
    credits = json.loads(credits_file.read_text(encoding="utf8")) if credits_file.exists() else {}
    credits[dest] = {
        "title": title.removeprefix("File:"),
        "credit": artist[:80],
        "license": "Public domain" if lic.lower().startswith(("public domain", "pd")) else lic,
        "source": ii.get("descriptionurl", f"https://commons.wikimedia.org/wiki/{urllib.parse.quote(title)}"),
        "kind": flags.get("kind", "photo"),
    }
    credits_file.write_text(json.dumps(credits, indent=2, ensure_ascii=False) + "\n", encoding="utf8")
    print(f"OK {dest} ({out.stat().st_size // 1024} KB) {lic} · {artist[:60]}")


if __name__ == "__main__":
    main()
