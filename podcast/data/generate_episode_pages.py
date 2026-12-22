"""
Generate static HTML pages for every podcast episode.
Output: /wedeepen/deepen-with-christina/<slug>/index.html — one per episode.
URL structure matches the existing wedeepen.com pattern for SEO preservation.

Re-run this script any time episodes.json is refreshed, then
`npm run nav:sync` (it stamps the nav and footer rows). The weekly podcast
sync (scripts/podcast/sync-feed.py) does both.
"""
import json, re, os, html, sys
from urllib.parse import quote
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
EPISODES_FILE = Path(__file__).resolve().parent / "episodes.json"
OUTPUT_DIR = ROOT / "deepen-with-christina"

def slugify(title: str) -> str:
    s = title.lower()
    s = re.sub(r"[^\w\s-]", "", s)
    s = re.sub(r"[\s_]+", "-", s)
    s = re.sub(r"-+", "-", s)
    return s.strip("-")

def show_name(title: str) -> str:
    """The show a given episode aired under.

    The feed was renamed to Mastering Love with Christina Weber at ML 001.
    Earlier episodes keep the name they were published and indexed under —
    they are a real search asset, and relabelling history helps nobody.
    """
    return "Mastering Love with Christina Weber" if title.upper().startswith("ML ") else "Deepen with Christina"


OTHER_SHOW_NAME = {
    "Mastering Love with Christina Weber": "Deepen with Christina",
    "Deepen with Christina": "Mastering Love with Christina Weber",
}


# Bare URLs and email addresses in the show notes are rendered as clickable
# link text rather than raw URLs: instagram.com/foo becomes @foo, everything
# else becomes host + path with the scheme, www. and trailing slash dropped.
LINK_TOKEN_RE = re.compile(r'(https?://[^\s<>"]+|\b[\w.+-]+@[\w-]+\.[\w.-]+\b)')
TRAILING_PUNCT = '.,;:!?)]}\''


def link_label(url: str) -> str:
    """Human-readable text for a URL."""
    rest = url.split("://", 1)[1] if "://" in url else url
    host, _, path = rest.partition("/")
    host = host.lower()
    if host.startswith("www."):
        host = host[4:]
    path = "/" + path if path else ""
    path = path.rstrip("/")
    if host == "instagram.com" and path:
        return "@" + path.lstrip("/").split("/")[0]
    return host + path


# Show-notes link cleanup (from the 2026-10 site audit). The notes come from the
# podcast feed, so the fixes live here rather than in episodes.json.
GLUED_LABEL_RE = re.compile(r"^(https?://\S+?[a-z0-9/])(Instagram|Linkedin|LinkedIn|Facebook|Website|YouTube|Youtube|Twitter|TikTok)$")
DEAD_LINK_PREFIXES = (
    "https://network.wedeepen.com",        # retired community domain
    "https://wedeepen.com/unleash",        # old event pages that now redirect
    "https://wedeepen.com/guide/",         # back to the episode itself or home
    "https://wedeepen.com/kash-codes",
    "https://wedeepen.com/humhum",
    "https://somaticsexualwholeness.com",  # guest site with a broken certificate
)
LINK_UPGRADES = {"http://imarituakli.com": "https://imarituakli.com"}


def ensure_main(page: str) -> str:
    """Wrap the content in <main id="main"> (accessibility landmark). Same logic as
    scripts/lib/ensure-main.mjs; safe to run more than once."""
    footer = page.rfind("<footer")
    if footer == -1:
        return page
    line_start = lambda i: page.rfind("\n", 0, i) + 1
    if not re.search(r"<main\b", page):
        nav = page.find('id="mobile-nav"')
        first = page.find("<section", 0 if nav == -1 else nav)
        if first == -1 or first > footer:
            return page
        a = line_start(first)
        before = page[:a].rstrip()
        if before.endswith("-->"):  # keep a section's comment banner with it
            a = line_start(before.rfind("<!--"))
        b = line_start(footer)
        return page[:a] + '  <main id="main">\n' + page[a:b] + "  </main>\n" + page[b:]
    if "</main>" not in page:
        b = line_start(footer)
        return page[:b] + "  </main>\n" + page[b:]
    return page


def linkify(escaped: str) -> str:
    """Turn bare URLs/emails in already-escaped text into anchors."""
    def repl(m):
        token = m.group(0)
        trail = ""
        while token and token[-1] in TRAILING_PUNCT:
            trail = token[-1] + trail
            token = token[:-1]
        if not token:
            return m.group(0)
        raw = html.unescape(token)
        # A label glued onto the URL in the feed ("...jbauwdjbInstagram:").
        glued = GLUED_LABEL_RE.match(raw) if trail.startswith(":") else None
        if glued:
            raw, token = glued.group(1), html.escape(glued.group(1))
            trail = " " + glued.group(2) + trail
        raw = LINK_UPGRADES.get(raw, raw)
        if raw.startswith(DEAD_LINK_PREFIXES):
            return html.escape(link_label(raw)) + trail  # keep the text, drop the dead link
        if "@" in raw and "://" not in raw:
            return f'<a href="mailto:{raw}" class="ep-link">{html.escape(raw)}</a>' + trail
        internal = "wedeepen.com" in raw.split("/")[2].lower() if "://" in raw else False
        target = "" if internal else ' target="_blank" rel="noopener"'
        return (
            f'<a href="{html.escape(raw, quote=True)}"{target} class="ep-link">'
            f'{html.escape(link_label(raw))}</a>' + trail
        )

    return LINK_TOKEN_RE.sub(repl, escaped)


DASH_RE = re.compile(r"\s*(?:—|&mdash;)\s*")

def strip_em_dashes(text: str) -> str:
    """House style: no em dashes. A short label before the dash (show-note
    bullets like "- Topic — explanation") becomes "Topic: explanation";
    everything else becomes a comma."""
    if not text or ("—" not in text and "&mdash;" not in text):
        return text
    out = []
    for line in text.split("\n"):
        parts = DASH_RE.split(line)
        if len(parts) == 1:
            out.append(line); continue
        head = parts[0]
        label = head.lstrip("-•* ").strip()
        colon = (line.lstrip().startswith(("-", "•", "*")) or len(parts) == 2) and 0 < len(label) <= 60 and not re.search(r"[.!?]$", label)
        s = head + (": " if colon else ", ") + parts[1]
        for p in parts[2:]:
            s += ", " + p
        out.append(s)
    return "\n".join(out)


# Search titles and descriptions. The on-page H1 and og:title keep the full
# episode title with its number; <title> and the meta description are written
# for the results page: guest first (that's what people search), 60 characters
# max, and a description that ends on a whole sentence. An episode can set
# "page_title" in episodes.json to choose its <title> (the URL keeps "title").
EP_CODE_RE = re.compile(r"^\s*(?:DWC|YLA|ML)\s*:?\s*\d{0,3}\s*:?\s*", re.I)

def seo_title(title: str, show: str) -> str:
    core = EP_CODE_RE.sub("", title).strip() or title
    m = re.match(r"(.+)\s+with\s+(.+)$", core, re.I)
    if m and len(m.group(2)) <= 40:
        core = f"{m.group(2).strip()}: {m.group(1).strip().rstrip(':')}"
    for suffix in (f" | {show}", " | WeDeepen Podcast", ""):
        if len(core) + len(suffix) <= 60:
            return core + suffix
    cut = core[:57].rsplit(" ", 1)[0].rstrip(",:;&-")
    return cut + "…"

def seo_description(text: str, limit: int = 155) -> str:
    text = re.sub(r"\s+", " ", text or "").strip()
    out = ""
    for sentence in re.split(r"(?<=[.!?])\s+", text):
        if len(out) + len(sentence) + (1 if out else 0) > limit:
            break
        out = f"{out} {sentence}".strip()
    if len(out) >= 70:
        return out
    return (text[: limit - 1].rsplit(" ", 1)[0].rstrip(",;:") + "…") if len(text) > limit else text


def libsyn_embed_slug(link: str) -> str:
    """Extract the last path segment from the Libsyn link for embed URL construction."""
    return link.rstrip("/").split("/")[-1]

# "Practice this live" box under the show notes (Christina, Nov 19, 2026).
# Matches the episode's topic to one of the homepage "Build the skills" lines.
# First matching rule wins; an episode can override with "practice" in
# episodes.json (the headline text). Keep the lines in sync with index.html.
PRACTICE_RULES = [
    (("drama triangle", "conflict", "fight", "argu", "repair", "rupture", "anger"), "Turn conflict into closeness."),
    (("hard conversation", "difficult conversation", "communicat", "boundar", "feedback"), "Have the hard conversations that bring you closer."),
    (("desire", "sex", "erotic", "tantra", "tantric", "pleasure", "orgasm", "kink", "bdsm", "libido", "turn on", "seduct"), "Feel desired, and keep desire alive over time."),
    (("play", "fun", "flirt", "laugh"), "Bring more play and pleasure into love."),
    (("attachment", "secure", "trust", "jealous", "open relationship", "polyam", "non-monog", "uncertain"), "Grow trust that can hold change and uncertainty."),
    (("dating", "date ", "match", "soulmate", "single", "attract", "partner", "marriage", "human design"), "Choose relationships that align with the life you want."),
    (("trauma", "heal", "pattern", "childhood", "shadow", "wound", "ego", "breakup", "heartbreak", "divorce"), "Spot your patterns and choose new ones."),
    (("purpose", "need", "ask for", "self-worth", "worth", "confidence", "manifest"), "Know what you want, and ask for it."),
]
PRACTICE_DEFAULT = "Get even better at love."


def practice_line(ep: dict) -> str:
    if ep.get("practice"):
        return ep["practice"]
    # The title says what the episode is about; the description is the fallback.
    for field in ("title", "description"):
        text = str(ep.get(field, "")).lower()
        for words, line in PRACTICE_RULES:
            # Word-start match, so "play" doesn't hit "display" and "argu" still hits "argue".
            if any(re.search(r"\b" + re.escape(w.strip()), text) for w in words):
                return line
    return PRACTICE_DEFAULT


def practice_box(ep: dict) -> str:
    line = html.escape(practice_line(ep))
    return f"""
  <!-- PRACTICE THIS LIVE (generated: practice_box) -->
  <section class="pb-16 md:pb-20 px-6" style="background:#221618;">
    <div class="max-w-3xl mx-auto">
      <div class="rounded-2xl p-6 md:p-8" style="background: rgba(201,162,119,0.08); border: 1px solid rgba(201,162,119,0.3);">
        <p class="text-gold text-xs tracking-[0.25em] uppercase font-semibold mb-3">Practice this live</p>
        <h2 class="font-heading text-2xl md:text-3xl font-normal leading-snug mb-3">{line}</h2>
        <p class="text-white/65 leading-relaxed mb-6">This episode is a taste. Inside the WeDeepen Membership, you train to get even better at love, every week, with expert faculty and people going deep in their own love lives.</p>
        <div class="flex flex-col sm:flex-row sm:items-center gap-4">
          <a data-cta="episode-practice" href="https://wedeepen.com/checkout/?price_id=368281&amp;utm_content=episode-practice" class="btn-rose text-center">Start my 14 free days</a>
          <span class="text-white/45 text-sm">$99 a month after. Cancel anytime, on your own.</span>
        </div>
      </div>
    </div>
  </section>
"""

def render_episode_page(ep: dict, related: list) -> str:
    ep = {**ep, **{k: strip_em_dashes(ep[k]) for k in ("title", "description", "description_full", "description_html") if ep.get(k)}}
    title_esc = html.escape(ep["title"])
    desc_esc = html.escape(ep.get("description", ""))[:400]
    seo_desc_esc = html.escape(seo_description(ep.get("description", "")))
    # Use full description if available, fall back to short
    desc_full_raw = ep.get("description_full") or ep.get("description", "")
    # Convert to HTML: escape, then turn paragraph breaks into <p> tags
    desc_full_escaped = html.escape(desc_full_raw)
    desc_long_html = "".join(
        f"<p>{linkify(para).replace(chr(10), '<br>')}</p>"
        for para in desc_full_escaped.split("\n\n")
        if para.strip()
    )
    # Hand-written show notes (episodes.json "description_html") replace the
    # feed text on the page. Sync never touches this field. Links get the
    # site's link style; off-site links open in a new tab.
    if ep.get("description_html"):
        def style_link(m):
            href = m.group(1)
            # Book links earn WeDeepen's Bookshop.org affiliate share: add our
            # affiliate id to any bookshop.org link that doesn't carry one.
            if "bookshop.org" in href and "affiliate=" not in href and "/a/132146/" not in href:
                href += ("&amp;" if "?" in href else "?") + "affiliate=132146"
            ext = "" if re.match(r"https://(www\.)?wedeepen\.com", href) else ' target="_blank" rel="noopener"'
            return f'<a href="{href}"{ext} class="ep-link">'
        desc_long_html = re.sub(r'<a href="([^"]+)">', style_link, ep["description_html"])
    slug = slugify(ep["title"])
    show = show_name(ep["title"])
    # Percent-encode accented slugs (René, Iván) so the canonical matches the
    # sitemap, which build-sitemap.mjs writes with encodeURI.
    url_path = quote(f"/deepen-with-christina/{slug}/")
    image = ep.get("image") or "/images/podcast-artwork.png"
    image_abs = image if image.startswith("http") else f"https://wedeepen.com{image}"
    duration = ep.get("duration", "")
    date_pretty = ep.get("date_pretty", "")
    date_iso = ep.get("date", "")
    ep_num = ep.get("episode", "")
    audio_url = ep.get("audio", "")
    youtube_id = ep.get("youtube_id", "")

    # Platform buttons deep-link to the episode when we have its URL/id,
    # falling back to the show-level page for the older back catalog.
    spotify_url = ep.get("spotify") or "https://open.spotify.com/show/1Aq7R8l77roUrzY9q4DO1l"
    apple_url = ep.get("apple") or "https://podcasts.apple.com/us/podcast/deepen-with-christina/id1267527313"
    youtube_url = f"https://www.youtube.com/watch?v={youtube_id}" if youtube_id else "https://www.youtube.com/@wedeepen"

    # Link previews (WhatsApp, iMessage, social): Mastering Love video episodes
    # share the episode's YouTube thumbnail (Christina and the guest on set),
    # read live from YouTube so a thumbnail changed in Studio shows up here too.
    # Episodes without a video share the podcast artwork, from the small copy
    # scripts/podcast/make-share-images.py makes: Libsyn's 1-3 MB PNGs are
    # over WhatsApp's ~300 KB limit, so it showed the site icon instead.
    share_image, share_w, share_h, share_type = image_abs, 1400, 1400, "image/png"
    if (ROOT / "images/podcast/share" / f"{slug}.jpg").exists():
        share_image = "https://wedeepen.com" + quote(f"/images/podcast/share/{slug}.jpg")
        share_w, share_h, share_type = 1200, 1200, "image/jpeg"
    if youtube_id and ep["title"].startswith("ML "):
        share_image = f"https://i.ytimg.com/vi/{youtube_id}/maxresdefault.jpg"
        share_w, share_h, share_type = 1280, 720, "image/jpeg"

    # YouTube embed (video episodes) — rendered above the audio player when present.
    youtube_embed = f"""
  <!-- VIDEO -->
  <section class="pb-8 md:pb-12 px-6">
    <div class="max-w-4xl mx-auto">
      <div class="aspect-video rounded-2xl overflow-hidden shadow-2xl bg-black" style="box-shadow: 0 20px 60px rgba(0,0,0,0.6);">
        <iframe data-yt-src="https://www.youtube-nocookie.com/embed/{youtube_id}" title="{title_esc}" loading="lazy" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen class="w-full h-full"></iframe>
      </div>
      <p class="text-white/45 text-xs text-center mt-3">Video episode &middot; <a href="https://www.youtube.com/watch?v={youtube_id}" target="_blank" rel="noopener" class="text-gold hover:underline">Watch on YouTube</a></p>
    </div>
  </section>
""" if youtube_id else ""

    # Audio player: Apple Podcasts' embed when the episode has an Apple link (René, Dec 15, 2026:
    # it looks better than Libsyn's player and the plain audio bar); otherwise the native player.
    apple_m = re.search(r"[?&]i=(\d+)", ep.get("apple") or "")
    if apple_m:
        audio_player = f"""<iframe src="https://embed.podcasts.apple.com/us/podcast/id1267527313?i={apple_m.group(1)}&amp;theme=dark" title="Listen to {title_esc} on Apple Podcasts" height="175" frameborder="0" loading="lazy" allow="autoplay *; encrypted-media *; fullscreen *; clipboard-write" sandbox="allow-forms allow-popups allow-same-origin allow-scripts allow-storage-access-by-user-activation allow-top-navigation-by-user-activation" style="width:100%; max-width:100%; overflow:hidden; border-radius:12px; background:transparent;"></iframe>"""
    else:
        audio_player = f"""<div class="rounded-xl p-5 md:p-6" style="background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.08); box-shadow: 0 10px 40px rgba(0,0,0,0.25);">
        <audio controls preload="none" class="w-full" style="height: 54px;">
          <source src="{audio_url}" type="audio/mpeg">
          Your browser doesn't support HTML5 audio. <a href="{audio_url}" class="text-gold underline">Download the MP3</a>.
        </audio>
      </div>"""

    # Native audio URL from RSS enclosure (reliable, no external embed dependency)
    libsyn_slug = libsyn_embed_slug(ep.get("link", ""))

    related_cards = "\n".join([f"""
          <a href="{quote(f"/deepen-with-christina/{slugify(r['title'])}/")}" class="flex gap-4 p-4 rounded-xl transition" style="background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.06);">
            <div class="flex-shrink-0 w-16 h-16 rounded-lg overflow-hidden bg-charcoal">
              <img src="{r.get('image') or '/images/podcast-artwork-640.jpg'}" alt="" class="w-full h-full object-cover" loading="lazy" onerror="this.src='/images/podcast-artwork-640.jpg'">
            </div>
            <div class="flex-1 min-w-0">
              <h4 class="text-white text-sm font-semibold leading-tight line-clamp-2">{html.escape(r['title'])}</h4>
            </div>
          </a>""" for r in related])

    json_ld = {
        "@context": "https://schema.org",
        "@type": "PodcastEpisode",
        "name": ep["title"],
        "description": ep.get("description", "")[:500],
        "datePublished": date_iso,
        "associatedMedia": {
            "@type": "MediaObject",
            "contentUrl": audio_url,
        } if audio_url else None,
        # One series entity across the rename: episodes keep the name they
        # aired under, and the @id + alternateName tie both names together.
        "partOfSeries": {
            "@type": "PodcastSeries",
            "@id": "https://wedeepen.com/podcast/#podcast",
            "name": show,
            "alternateName": OTHER_SHOW_NAME[show],
            "url": "https://wedeepen.com/podcast/",
        },
        "image": image_abs,
        "url": f"https://wedeepen.com{url_path}",
    }
    json_ld = {k: v for k, v in json_ld.items() if v is not None}

    breadcrumb_ld = {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "Home", "item": "https://wedeepen.com/"},
            {"@type": "ListItem", "position": 2, "name": "Podcast", "item": "https://wedeepen.com/podcast/"},
            {"@type": "ListItem", "position": 3, "name": ep["title"], "item": f"https://wedeepen.com{url_path}"},
        ],
    }

    return f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">

  <!-- Google tag (gtag.js) -->
  <script async src="https://www.googletagmanager.com/gtag/js?id=G-LZ0EY5X593"></script>
  <script>
    window.dataLayer = window.dataLayer || [];
    function gtag(){{dataLayer.push(arguments);}}
    gtag('js', new Date());
    // Ad-review crawlers and headless browsers load pages too; skip GA4 for them so they
    // don't show up as (not set) / Unassigned sessions.
    if (!navigator.webdriver && !/bot|crawl|spider|facebookexternalhit|meta-external|HeadlessChrome|Lighthouse/i.test(navigator.userAgent)) gtag('config', 'G-LZ0EY5X593');
  </script>
  <!-- Microsoft Clarity -->
  <script type="text/javascript">
    (function(c,l,a,r,i,t,y){{
      c[a]=c[a]||function(){{(c[a].q=c[a].q||[]).push(arguments)}};
      t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
      y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
    }})(window, document, "clarity", "script", "z2chqpt354");
  </script>
  <script src="/js/checkout-tracking.js?v=3" defer></script>

  <title>{html.escape(ep.get("page_title") or seo_title(ep["title"], show))}</title>
  <meta name="description" content="{seo_desc_esc}">
  <meta name="robots" content="index, follow">
  <link rel="canonical" href="https://wedeepen.com{url_path}">

  <meta property="og:type" content="article">
  <meta property="og:url" content="https://wedeepen.com{url_path}">
  <meta property="og:title" content="{title_esc}">
  <meta property="og:description" content="{desc_esc}">
  <meta property="og:image" content="{share_image}">
  <meta property="og:image:width" content="{share_w}">
  <meta property="og:image:height" content="{share_h}">
  <meta property="og:image:type" content="{share_type}">
  <meta property="og:site_name" content="{show}">

  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="{title_esc}">
  <meta name="twitter:description" content="{desc_esc}">
  <meta name="twitter:image" content="{share_image}">

  <script type="application/ld+json">
  {json.dumps(json_ld, indent=2)}
  </script>
  <script type="application/ld+json">
  {json.dumps(breadcrumb_ld, indent=2)}
  </script>

  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,wght@0,300;0,400;0,500;0,600;0,700;1,400;1,500&family=Playfair+Display:ital,wght@0,400;0,500;0,600;0,700;1,400;1,500&display=swap" rel="stylesheet">

  <script src="https://cdn.tailwindcss.com"></script>
  <script>
    tailwind.config = {{
      theme: {{
        extend: {{
          colors: {{
            rose:    {{ deep: '#A01B4A', light: '#C4577A' }},
            pink:    {{ hot: '#D92B6F', bright: '#FF4F8C', glow: 'rgba(232,51,122,0.25)' }},
            teal:    {{ DEFAULT: '#C9A277', light: '#D4B78C', dark: '#A8855C' }},
            gold:    {{ DEFAULT: '#C9A277', light: '#D4B78C', dark: '#A8855C' }},
            charcoal: '#2D2D2D',
            cream:   '#F4EDE0',
            ink:     '#1A1A1A',
            black:   '#1A1A1A',
            softgray: '#F5F5F5',
          }},
          fontFamily: {{
            heading: ['"Playfair Display"', 'Georgia', 'serif'],
            body:    ['"DM Sans"', 'Inter', 'system-ui', 'sans-serif'],
          }},
          maxWidth: {{ site: '1200px' }},
        }},
      }},
    }}
  </script>

  <style>
    html {{ scroll-behavior: smooth; }}
    body {{ font-family: 'DM Sans', 'Inter', system-ui, sans-serif; }}
    .wd-header {{ backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px); transition: background-color 0.3s ease, box-shadow 0.3s ease; }}
    .wd-header.scrolled {{ background-color: rgba(26,26,26,0.95); box-shadow: 0 2px 20px rgba(0,0,0,0.3); }}
    .btn-rose {{ background: #A01B4A; color: #fff; padding: 14px 32px; border-radius: 9999px; font-weight: 600; font-size: 0.95rem; transition: background 0.3s, transform 0.2s; display: inline-block; text-decoration: none; }}
    .btn-rose:hover {{ background: #851437; transform: translateY(-1px); }}
    .btn-outline {{ border: 1.5px solid #C9A277; color: #C9A277; padding: 14px 32px; border-radius: 9999px; font-weight: 600; font-size: 0.95rem; transition: background 0.3s, color 0.3s, transform 0.2s; display: inline-block; text-decoration: none; }}
    .btn-outline:hover {{ background: #C9A277; color: #1A1A1A; transform: translateY(-1px); }}
    .mobile-nav {{ transform: translateX(100%); transition: transform 0.35s ease; }}
    .mobile-nav.open {{ transform: translateX(0); }}
    .line-clamp-2 {{ display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }}
    .episode-body {{ white-space: pre-wrap; }}
    .episode-body p {{ margin-bottom: 1em; }}
    .episode-body ul {{ list-style: disc; padding-left: 1.25em; margin-bottom: 1em; }}
    .episode-body li {{ margin-bottom: 0.25em; }}
    .episode-body strong {{ color: #fff; font-weight: 600; }}
    .ep-link {{ color: #C9A277; text-decoration: none; border-bottom: 1px solid rgba(201,162,119,0.35); transition: color 0.2s, border-color 0.2s; overflow-wrap: anywhere; }}
    .ep-link:hover {{ color: #E0BE93; border-bottom-color: #E0BE93; }}
  </style>
  <!-- Favicon — locked, see CLAUDE.md (do not change without explicit request) -->
  <link rel="icon" type="image/svg+xml" href="/favicon.svg">
  <link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png">
  <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">
  <link rel="icon" type="image/png" sizes="48x48" href="/favicon-48x48.png">
  <link rel="icon" type="image/png" sizes="192x192" href="/favicon-192x192.png">
  <link rel="icon" type="image/png" sizes="512x512" href="/favicon-512x512.png">
  <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">
  <link rel="manifest" href="/site.webmanifest">
  <link rel="shortcut icon" href="/favicon.ico">
</head>
<body class="bg-ink text-white">

  <header id="wd-header" class="wd-header fixed top-0 left-0 right-0 z-50" style="background: rgba(20,16,18,0.92); border-bottom: 1px solid rgba(255,255,255,0.06);">
    <div class="max-w-site mx-auto flex items-center justify-between px-6 py-4">
      <a href="/" class="flex flex-1 items-center">
        <img src="/images/deepen-logo-white.png" alt="DeePeN" class="h-7 w-auto">
      </a>
      <nav class="hidden lg:flex items-center gap-7 text-sm font-medium">

        <!-- nav:links -->
        <a href="/" class="text-white hover:text-white transition">Membership</a>
        <a href="/love-immersion/october-2026/" class="text-white/80 hover:text-white transition">Love Immersion</a>
        <a href="/events/" class="text-white/80 hover:text-white transition">Events</a>
        <a href="/faculty/" class="text-white/80 hover:text-white transition">Faculty</a>
        <a href="/reviews/" class="text-white/80 hover:text-white transition">Reviews</a>
        <a href="/podcast/" class="text-white/80 hover:text-white transition">Podcast</a>
        <a href="/about/" class="text-white/80 hover:text-white transition">About</a>
        <!-- /nav:links -->
      </nav>
      <div class="flex flex-1 items-center justify-end lg:justify-start lg:pl-10 gap-4">

        <!-- nav:cta -->
        <a href="https://network.wedeepen.com/c/member-s-calendar" class="text-white/80 hover:text-white transition text-sm font-medium whitespace-nowrap hidden sm:inline-block">Log In</a>
        <a href="https://wedeepen.com/checkout/?price_id=368281" class="btn-rose text-sm !py-2.5 !px-6 whitespace-nowrap hidden sm:inline-block">Join</a>
        <!-- /nav:cta -->

        <button id="mobile-toggle" class="lg:hidden text-white p-2" aria-label="Open menu">
          <svg width="24" height="24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M3 12h18M3 18h18"/></svg>
        </button>
      </div>
    </div>
  </header>

  <div id="mobile-nav" class="mobile-nav fixed inset-0 z-[60] bg-ink/98 flex flex-col pt-20 px-8">
    <button id="mobile-close" class="absolute top-5 right-5 text-white p-2" aria-label="Close menu">
      <svg width="24" height="24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 6l12 12M18 6L6 18"/></svg>
    </button>
    <nav class="flex flex-col gap-6 text-lg font-medium">

      <!-- nav:links -->
      <a href="/" class="text-white hover:text-gold transition">Membership</a>
      <a href="/love-immersion/october-2026/" class="text-white hover:text-gold transition">Love Immersion</a>
      <a href="/events/" class="text-white hover:text-gold transition">Events</a>
      <a href="/faculty/" class="text-white hover:text-gold transition">Faculty</a>
      <a href="/reviews/" class="text-white hover:text-gold transition">Reviews</a>
      <a href="/podcast/" class="text-white hover:text-gold transition">Podcast</a>
      <a href="/about/" class="text-white hover:text-gold transition">About</a>
      <!-- /nav:links -->

          <!-- nav:cta -->
          <a href="https://wedeepen.com/checkout/?price_id=368281" class="btn-rose text-center mt-4">Join</a>
          <a href="https://network.wedeepen.com/c/member-s-calendar" class="text-white/70 hover:text-white transition text-center">Log In</a>
          <!-- /nav:cta -->
    </nav>
  </div>


  <!-- EPISODE HERO -->
  <section class="pt-32 md:pt-36 pb-12 md:pb-16 px-6">
    <div class="max-w-4xl mx-auto">
      <a href="/podcast/" class="text-gold text-sm hover:underline inline-flex items-center gap-2 mb-6">&larr; Back to all episodes</a>
      <div class="grid md:grid-cols-3 gap-8 md:gap-10 items-start">

        <div class="md:col-span-1">
          <div class="aspect-square rounded-2xl overflow-hidden shadow-2xl max-w-xs mx-auto md:max-w-full" style="box-shadow: 0 20px 60px rgba(0,0,0,0.6);">
            <img src="{image}" alt="{title_esc}" class="w-full h-full object-cover" loading="eager" onerror="this.src='/images/podcast-artwork-640.jpg'">
          </div>
        </div>

        <div class="md:col-span-2">
          <p class="text-gold text-xs tracking-[0.25em] uppercase font-semibold mb-3">{show}</p>
          <h1 class="font-heading text-3xl md:text-4xl lg:text-5xl font-normal leading-tight mb-5">{title_esc}</h1>
          {('<div class="flex items-center gap-4 text-white/55 text-sm mb-6"><span>' + duration + '</span></div>') if duration else ''}
          <div class="flex flex-wrap gap-3">
            <a href="{spotify_url}" target="_blank" rel="noopener" class="inline-flex items-center gap-2 text-sm px-4 py-2 rounded-full" style="background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1);">
              <svg class="w-4 h-4" fill="#1DB954" viewBox="0 0 24 24"><path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z"/></svg>
              Spotify
            </a>
            <a href="{apple_url}" target="_blank" rel="noopener" class="inline-flex items-center gap-2 text-sm px-4 py-2 rounded-full" style="background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1);">
              <svg class="w-4 h-4" fill="#A855F7" viewBox="0 0 24 24"><path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm0 3.6c4.639 0 8.4 3.761 8.4 8.4s-3.761 8.4-8.4 8.4S3.6 16.639 3.6 12 7.361 3.6 12 3.6zm-.001 2.5a5.9 5.9 0 00-5.9 5.9 5.9 5.9 0 0011.8 0 5.9 5.9 0 00-5.9-5.9zm0 2.4a3.5 3.5 0 013.5 3.5 3.5 3.5 0 11-7 0 3.5 3.5 0 013.5-3.5z"/></svg>
              Apple Podcasts
            </a>
            <a href="{youtube_url}" target="_blank" rel="noopener" class="inline-flex items-center gap-2 text-sm px-4 py-2 rounded-full" style="background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1);">
              <svg class="w-4 h-4" fill="#FF0000" viewBox="0 0 24 24"><path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814z"/><path fill="#FFFFFF" d="M9.545 15.568V8.432L15.818 12z"/></svg>
              YouTube
            </a>
          </div>
        </div>

      </div>
    </div>
  </section>


  {youtube_embed}

  <!-- AUDIO PLAYER -->
  <section class="pb-12 md:pb-16 px-6">
    <div class="max-w-4xl mx-auto">
{audio_player}
    </div>
  </section>


  <!-- SHOW NOTES -->
  <section class="py-16 md:py-20 px-6" style="background: linear-gradient(180deg, #1A1A1A 0%, #221618 100%);">
    <div class="max-w-3xl mx-auto">
      <p class="text-gold text-xs tracking-[0.25em] uppercase font-semibold mb-5">Show Notes</p>
      <div class="text-white/75 text-base leading-relaxed episode-body">{desc_long_html}</div>
    </div>
  </section>

{practice_box(ep)}
  <!-- RELATED -->
  <section class="py-16 md:py-20 px-6 bg-ink">
    <div class="max-w-3xl mx-auto">
      <div class="mb-8">
        <p class="text-gold text-xs tracking-[0.25em] uppercase font-semibold mb-3">Also Listen</p>
        <h2 class="font-heading text-2xl md:text-3xl font-semibold">More Episodes</h2>
      </div>
      <div class="space-y-3">
        {related_cards}
      </div>
      <div class="text-center mt-10 flex flex-wrap justify-center gap-4">
        <a href="/podcast/" class="btn-outline">Browse all episodes</a>
        <a href="/podcast/archive/" class="btn-outline">Full episode archive</a>
      </div>
    </div>
  </section>


  <!-- CTA -->
  <section class="py-16 md:py-20 px-6" style="background: linear-gradient(135deg, #1A1A1A 0%, #2a1620 100%);">
    <div class="max-w-2xl mx-auto text-center">
      <h2 class="font-heading text-3xl md:text-4xl font-normal mb-5 leading-tight">Love the podcast? <span class="italic" style="color:#C4577A;">Come practice it.</span></h2>
      <p class="text-white/60 mb-8 leading-relaxed">The conversations here become practice inside the WeDeepen Membership. Live sessions every week, $99 a month.</p>
      <a href="https://wedeepen.com/checkout/?price_id=368281" class="btn-rose">Become a Member</a>
    </div>
  </section>


  <footer class="bg-ink border-t border-white/10 py-12">
    <script src="/js/lead-capture.js?v=60" defer></script>
    <script src="/js/mobile-site.js?v=7" defer></script>
    <div class="max-w-site mx-auto px-6 text-center">
      <a href="/" class="inline-block mb-4">
        <img src="/images/deepen-logo-white.png" alt="DeePeN" class="h-6 w-auto mx-auto opacity-60" loading="lazy" decoding="async">
      </a>
      <p class="text-white/55 text-xs">&copy; 2026 WeDeepen. All rights reserved. &nbsp;&middot;&nbsp; <a href="/terms/" class="hover:text-gold transition">Terms of Use</a> &nbsp;&middot;&nbsp; <a href="/privacy/" class="hover:text-gold transition">Privacy Policy</a></p>
    </div>
  </footer>


  <script>
    const header = document.getElementById('wd-header');
    window.addEventListener('scroll', () => {{ header.classList.toggle('scrolled', window.scrollY > 50); }});
    const mobileToggle = document.getElementById('mobile-toggle');
    const mobileClose = document.getElementById('mobile-close');
    const mobileNav = document.getElementById('mobile-nav');
    mobileToggle.addEventListener('click', () => mobileNav.classList.add('open'));
    mobileClose.addEventListener('click', () => mobileNav.classList.remove('open'));
    mobileNav.querySelectorAll('a').forEach(l => l.addEventListener('click', () => mobileNav.classList.remove('open')));
  </script>

</body>
</html>
"""


def main():
    with open(EPISODES_FILE) as f:
        data = json.load(f)

    episodes = data["episodes"]
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

    generated = 0
    for i, ep in enumerate(episodes):
        if not ep.get("title"):
            continue
        slug = slugify(ep["title"])
        if not slug:
            continue

        # Link to the immediate neighbours in the feed. The old logic pointed
        # every page at the same three newest episodes, which left 174 of 182
        # episodes with zero inbound internal links and made the back catalogue
        # reachable only via the sitemap. Neighbour links chain the whole
        # archive together so every episode earns inbound links.
        window = [j for j in (i - 2, i - 1, i + 1, i + 2) if 0 <= j < len(episodes)]
        related = [episodes[j] for j in window[:3]]

        page_html = render_episode_page(ep, related)
        out_dir = OUTPUT_DIR / slug
        out_dir.mkdir(parents=True, exist_ok=True)
        (out_dir / "index.html").write_text(ensure_main(page_html), encoding="utf-8")
        generated += 1

    print(f"Generated {generated} episode pages into {OUTPUT_DIR}")

if __name__ == "__main__":
    main()
