#!/usr/bin/env node
/**
 * build-membership.mjs — /membership/ is a copy of the homepage.
 *
 * Ad traffic goes to /membership/ so it can be measured on its own, but the
 * page should say exactly what the homepage says. This rebuilds
 * membership/index.html from index.html, changing only what has to differ:
 *   - noindex (the homepage is the page that ranks; no duplicate in search)
 *   - canonical + og:url point at /membership/
 *   - title says Membership, so ad and analytics reports are easy to read
 *   - Meta ViewContent fires after PageView (membership-intent signal)
 *   - no JSON-LD (the homepage owns the Organization/FAQ structured data)
 *   - nothing else: since Nov 13, 2026 the visible page (copy, sections,
 *     buttons, layout) is the homepage as is. Christina edits index.html and
 *     /membership/b/ follows. (Audience pages still get audienceCopy().)
 *
 * The /membership/ vs /membership/b/ A/B test ended in Oct 2026; /membership/b/
 * is now the one ad landing page. membership/b/index.html is the full page
 * (GA4 content_group 'Membership B', Meta ViewContent name and
 * utm_content=membership-b on checkout links are kept so reporting stays
 * continuous), with canonical + og:url on /membership/b/. membership/index.html
 * is a small redirect to /membership/b/ that keeps the query string (UTMs,
 * fbclid, gclid) and hash, so old links and bookmarks still land.
 *
 * /membership/practice/ (Perel + lookalike Meta ads) was the homepage copy Nov 19 - Dec 4, 2026; since Dec 4 it is
 * built by scripts/start-pages.mjs (PRACTICE) like the start pages. buildMembershipPractice is kept but unused.
 * (buildMembershipPractice had: own canonical, GA4 group, ViewContent name, practice_ utm on checkout links.)
 *
 * Edit index.html, never membership/index.html or membership/b/index.html (membership/practice/: edit PRACTICE in scripts/start-pages.mjs). Then run
 * `node scripts/build-membership.mjs` and `npm run nav:sync` (it marks the
 * active menu item). The membership-mirror workflow does both on push.
 * Add --check to exit non-zero if membership/index.html is out of date.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SEGMENTS, buildSegment } from './membership-segments.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'index.html');
const OUT = path.join(ROOT, 'membership', 'index.html');
const OUT_B = path.join(ROOT, 'membership', 'b', 'index.html');
const OUT_P = path.join(ROOT, 'membership', 'practice', 'index.html');
const URL = 'https://wedeepen.com/membership/';
const TITLE = 'WeDeepen Membership | Get Even Better at Love';

function replaceOnce(html, pattern, replacement, label) {
  const next = html.replace(pattern, replacement);
  if (next === html) throw new Error(`build-membership: couldn't find ${label} in index.html`);
  return next;
}

export function buildMembership(home) {
  let html = home;
  html = replaceOnce(html, /<meta name="robots" content="[^"]*">/, '<meta name="robots" content="noindex, follow">', 'robots meta');
  html = replaceOnce(html, /<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${URL}">`, 'canonical');
  html = replaceOnce(html, /<meta property="og:url" content="[^"]*">/, `<meta property="og:url" content="${URL}">`, 'og:url');
  html = replaceOnce(html, /<title>[^<]*<\/title>/, `<title>${TITLE}</title>`, 'title');
  html = replaceOnce(html, /^([ \t]*)fbq\('track', 'PageView'\);\n/m,
    (m, indent) => `${m}${indent}fbq('track', 'ViewContent', { content_name: 'WeDeepen Membership', content_category: 'Membership' });\n`,
    'Meta PageView');

  html = heroPoster(html);

  html = html.replace(/[ \t]*<script type="application\/ld\+json">[\s\S]*?<\/script>\n/g, '');
  html = replaceOnce(html, /<html([^>]*)>/,
    '<!-- Generated from index.html by scripts/build-membership.mjs. Edit index.html instead. -->\n<html$1>',
    '<html> tag');
  return html;
}

// Sales pages only, not the homepage (René, Nov 26, 2026). Clarity showed dead taps on the phone hero: the
// space kept for the background video stayed black wherever YouTube doesn't autoplay (iPhone Low Power
// Mode, some in-app browsers), and taps on it did nothing. So on every /membership/ page:
//   - a still photo sits under the video, and the video fades in only once it is actually playing;
//   - a tap on that photo area (above the headline) scrolls the headline, Join button and quiz into view.
export function heroPoster(page) {
  let html = page;
  html = replaceOnce(html,
    /<div class="hero-video-wrap" id="hero-video-wrap"([^>]*)><\/div>/,
    `<div class="hero-video-wrap has-poster" id="hero-video-wrap"$1><img class="hero-poster" src="/images/love-immersion-group-coaching.webp" srcset="/images/love-immersion-group-coaching-sm.webp 900w, /images/love-immersion-group-coaching.webp 1800w" sizes="100vw" width="1800" height="1199" alt="" aria-hidden="true" fetchpriority="high" decoding="async"></div>`,
    'hero video wrap');
  html = replaceOnce(html,
    /onStateChange: \(e\) => \{ if \(e\.data === 1\) killCaptions\(e\.target\); \}/,
    "onStateChange: (e) => { if (e.data === 1) { killCaptions(e.target); wrap.classList.add('is-playing'); } }",
    'hero video onStateChange');
  html = replaceOnce(html, /<\/head>/, `  <style>
    /* Hero photo under the background video (generated by build-membership.mjs: sales pages only). */
    .hero-video-wrap .hero-poster { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: center 35%; z-index: 0; }
    .hero-video-wrap.has-poster iframe { opacity: 0; transition: opacity .8s ease; }
    .hero-video-wrap.has-poster.is-playing iframe { opacity: 1; }
  </style>
</head>`, '</head>');
  html = replaceOnce(html, /<\/body>/, `  <script>
    // Hero photo tap (generated by build-membership.mjs: sales pages only). A tap on the photo
    // area above the headline brings the headline, Join button and quiz up the screen.
    (function () {
      var hero = document.getElementById('hero');
      if (!hero) return;
      hero.addEventListener('click', function (e) {
        if (e.target.closest('a, button, input, label, form, select, textarea')) return;
        var h1 = hero.querySelector('h1');
        if (!h1 || e.clientY >= h1.getBoundingClientRect().top) return;
        var header = document.getElementById('wd-header');
        var y = h1.getBoundingClientRect().top + window.pageYOffset - (header ? header.offsetHeight : 0) - 16;
        window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
        try { if (window.gtag) window.gtag('event', 'hero_photo_tap', { page: location.pathname }); } catch (err) {}
      });
    })();
  </script>
</body>`, '</body> (hero tap)');
  return html;
}

// Audience pages only (/membership/dating-again/, /membership/together/): the
// older ad-page copy swaps. Since Nov 13, 2026 /membership/b/ carries none of
// these: Christina edits the homepage and /membership/b/ mirrors it as is.
export function audienceCopy(membership) {
  let html = membership;
  // Price-card line: lead with value, not fear.
  html = replaceOnce(html,
    /\$99 a month is nothing next to what getting it wrong costs: years of your life, bad dates, divorce, starting over\./,
    'You&rsquo;ve spent years getting good at your work. This is 60 to 90 minutes a week for the thing that shapes everything else.',
    'price-card line');
  // Keep ad traffic on the $99 decision: drop the Love Immersion spotlight (FAQ still covers it).
  html = replaceOnce(html,
    /[ \t]*<!-- =+\s*SECTION 5: LOVE IMMERSION SPOTLIGHT[\s\S]*?(?=[ \t]*<!-- =+\s*SECTION 6: PHOTO GALLERY PREVIEW)/,
    '', 'Love Immersion spotlight');
  // Closing CTA in Christina's voice; single action.
  html = replaceOnce(html,
    /Make love a <span class="italic" style="color:#C9A277;">lifelong practice\.<\/span>/,
    'Come play <span class="italic" style="color:#C9A277;">with us.</span>',
    'closing headline');
  html = replaceOnce(html,
    /[ \t]*<a href="\/love-immersion\/[^"]*" class="btn-outline text-base">Join the Love Immersion waitlist<\/a>\n/,
    '', 'closing Love Immersion button');
  return html;
}

// /membership/b/: the A/B test twin. Same page; only the measurement differs.
export function buildMembershipB(membership) {
  let html = membership;
  html = replaceOnce(html, /<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${URL}b/">`, 'canonical (B)');
  html = replaceOnce(html, /<meta property="og:url" content="[^"]*">/, `<meta property="og:url" content="${URL}b/">`, 'og:url (B)');
  html = replaceOnce(html, /gtag\('config', 'G-LZ0EY5X593'\);/,
    "gtag('config', 'G-LZ0EY5X593', { content_group: 'Membership B', page_variant: 'B' });", 'GA4 config (B)');
  html = replaceOnce(html, /content_name: 'WeDeepen Membership'/, "content_name: 'WeDeepen Membership B'", 'ViewContent name (B)');
  html = replaceOnce(html, /(\/checkout\/\?price_id=\d+)"/g, '$1&amp;utm_content=membership-b"', 'checkout links (B)');
  html = replaceOnce(html, /Edit index\.html instead\. -->/, 'Edit index.html instead (B: see buildMembershipB). -->', 'generated note (B)');
  // The Nov 6 hero headline test ended Nov 13, 2026 (René): /membership/b/ shows the homepage hero.
  return html;
}

// /membership/practice/: the Perel-adjacent and lookalike Meta ads land here. Since Nov 19, 2026
// (René) it is the homepage as is, like /membership/b/; only the measurement differs:
// GA4 content_group 'Membership Practice', Meta ViewContent 'WeDeepen Membership Practice',
// and Circle checkout links carry the visitor's utm values with utm_content prefixed
// "practice_" (same attribution the old hand-written page used, so reports stay continuous).
export function buildMembershipPractice(membership) {
  let html = membership;
  html = replaceOnce(html, /<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${URL}practice/">`, 'canonical (practice)');
  html = replaceOnce(html, /<meta property="og:url" content="[^"]*">/, `<meta property="og:url" content="${URL}practice/">`, 'og:url (practice)');
  html = replaceOnce(html, /gtag\('config', 'G-LZ0EY5X593'\);/,
    "gtag('config', 'G-LZ0EY5X593', { content_group: 'Membership Practice', page_variant: 'practice' });", 'GA4 config (practice)');
  html = replaceOnce(html, /content_name: 'WeDeepen Membership'/, "content_name: 'WeDeepen Membership Practice'", 'ViewContent name (practice)');
  html = replaceOnce(html, /Edit index\.html instead\. -->/, 'Edit index.html instead (practice: see buildMembershipPractice). -->', 'generated note (practice)');
  html = replaceOnce(html, /<\/body>/, `  <script>
    // Ad attribution (practice): every checkout link carries the visitor's utm values,
    // with utm_content prefixed "practice_" so trials from this page can be told apart.
    (function () {
      try {
        var q = new URLSearchParams(location.search);
        var src = q.get('utm_source') || 'facebook';
        var med = q.get('utm_medium') || 'paid_social';
        var cmp = q.get('utm_campaign') || 'perel_membership';
        var cnt = 'practice' + (q.get('utm_content') ? '_' + q.get('utm_content') : '');
        document.querySelectorAll('a[href^="/checkout/?"]').forEach(function (a) {
          var u = new URL(a.href);
          u.searchParams.set('utm_source', src);
          u.searchParams.set('utm_medium', med);
          u.searchParams.set('utm_campaign', cmp);
          u.searchParams.set('utm_content', cnt);
          a.href = u.toString();
        });
      } catch (e) {}
    })();
  </script>
</body>`, '</body> (practice)');
  return html;
}

// /membership/: redirect to /membership/b/, keeping query string and hash.
export function buildMembershipRedirect() {
  const to = `${URL}b/`;
  return `<!DOCTYPE html>
<!-- Generated by scripts/build-membership.mjs. The A/B test ended; /membership/b/ is the landing page. -->
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="robots" content="noindex, follow">
  <title>WeDeepen Membership</title>
  <link rel="canonical" href="${to}">
  <script>location.replace('/membership/b/' + location.search + location.hash);</script>
  <noscript><meta http-equiv="refresh" content="0; url=/membership/b/"></noscript>
</head>
<body style="background:#1a1a1a;color:#fff;font-family:sans-serif;padding:24px">
  <p><a href="/membership/b/" style="color:#C9A277">Continue to WeDeepen Membership</a></p>
</body>
</html>
`;
}

const CHECK = process.argv.includes('--check');
const next = buildMembership(fs.readFileSync(SRC, 'utf8'));
const outputs = [[OUT, buildMembershipRedirect(), 'membership'], [OUT_B, buildMembershipB(next), 'membership/b']];
// Audience landing pages (scripts/membership-segments.mjs), built from the same page.
for (const seg of SEGMENTS) {
  outputs.push([path.join(ROOT, 'membership', seg.slug, 'index.html'), buildSegment(audienceCopy(next), seg), `membership/${seg.slug}`]);
}
// nav:sync rewrites the menu and the Log In / Join blocks afterwards, so compare outside them.
const strip = (s) => s.replace(/<!-- nav:(links|cta) -->[\s\S]*?<!-- \/nav:\1 -->/g, '');
let stale = false;
for (const [file, html, label] of outputs) {
  if (CHECK) {
    const current = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
    if (strip(current) !== strip(html)) { console.log(`${label}: out of date with index.html`); stale = true; }
    else console.log(`${label}: in sync`);
  } else {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, html);
    console.log(`${label}: rebuilt from index.html`);
  }
}
if (stale) process.exit(1);
