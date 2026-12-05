#!/usr/bin/env python3
"""
make-share-images.py: make a small JPEG copy of each episode's artwork for
link previews, at images/podcast/share/<slug>.jpg.

    python3 scripts/podcast/make-share-images.py          # make missing ones
    python3 scripts/podcast/make-share-images.py --force  # remake all

Why: Libsyn's episode art is a 2000x2000 PNG of 1-3 MB. WhatsApp ignores
og:image files over about 300 KB and shows the site icon instead, so every
episode link shared there showed the WeDeepen icon. These copies are
1200x1200 JPEGs under MAX_BYTES, served from wedeepen.com.

generate_episode_pages.py uses the copy for og:image / twitter:image when it
exists (Mastering Love video episodes keep their YouTube thumbnail).
sync-feed.py --build runs this before rebuilding, so new episodes get one.
Needs Pillow (pip install pillow).
"""
import io, json, sys, urllib.request
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "podcast/data"))
from generate_episode_pages import slugify  # noqa: E402

EPISODES = ROOT / "podcast/data/episodes.json"
OUT = ROOT / "images/podcast/share"
SIZE = 1200
MAX_BYTES = 250_000  # WhatsApp's limit is ~300 KB; leave headroom


def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": "wedeepen-site share-image builder"})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read()


def to_jpeg(data):
    im = Image.open(io.BytesIO(data))
    if im.mode in ("RGBA", "LA", "P"):
        im = im.convert("RGBA")
        bg = Image.new("RGB", im.size, (255, 255, 255))
        bg.paste(im, mask=im.split()[-1])
        im = bg
    else:
        im = im.convert("RGB")
    im.thumbnail((SIZE, SIZE), Image.LANCZOS)
    for q in (85, 80, 75, 70, 65, 60, 55, 50):
        buf = io.BytesIO()
        im.save(buf, "JPEG", quality=q, optimize=True, progressive=True)
        if buf.tell() <= MAX_BYTES:
            break
    return buf.getvalue()


def main():
    force = "--force" in sys.argv
    eps = json.loads(EPISODES.read_text(encoding="utf-8"))["episodes"]
    OUT.mkdir(parents=True, exist_ok=True)
    made = failed = 0
    for ep in eps:
        slug, src = slugify(ep.get("title", "")), ep.get("image", "")
        if not slug or not src.startswith("http"):
            continue
        dest = OUT / f"{slug}.jpg"
        if dest.exists() and not force:
            continue
        try:
            dest.write_bytes(to_jpeg(fetch(src)))
            made += 1
            print(f"  {dest.relative_to(ROOT)} ({dest.stat().st_size // 1000} KB)")
        except Exception as e:  # best effort: the page falls back to the Libsyn art
            failed += 1
            print(f"  WARN {slug}: {e}", file=sys.stderr)
    print(f"Share images: made {made}, failed {failed}.")


if __name__ == "__main__":
    main()
