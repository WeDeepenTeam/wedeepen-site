/**
 * start-pages.mjs — short, ad-matched membership pages at /membership/start/<slug>/.
 *
 * Why (René, Nov 24, 2026): Clarity showed 2 of 3 ad visitors never scroll the long practice page.
 * Each page opens on one pain, with three member videos right under it (the most-tapped thing on
 * the practice page, Clarity Nov 21-24),, in the words people use when they arrive (the same lines as the
 * checkout story and the phone quiz), then: the turn → member proof → how it works → the offer.
 * About five phone screens. Each page is matched to the Meta pain-clip ads on that theme.
 * Copy pre-approved by Christina (via René, Nov 24). Voice rules: no diagnosis, no outcome promises,
 * trial line verbatim, no session day named.
 *
 * Build: node scripts/start-pages.mjs  (writes membership/start/<slug>/index.html; never edit those by hand)
 */
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';

const TRIAL = 'Your first 14 days are free. After that it&rsquo;s $99/month, our founding member rate. Cancel anytime.';

export const PAGES = [
  {
    slug: 'dating',
    group: 'Start Dating',
    title: 'Dating again, and it&rsquo;s so different now | WeDeepen',
    description: 'Dating again after years away? Practice it live with expert faculty and people doing the same work. 14 days free, then $99/month.',
    h1: '&ldquo;I&rsquo;m dating again and it&rsquo;s so <em>different</em> now.&rdquo;',
    sub: 'Apps. Texts you can&rsquo;t read. A pace nobody explained. It&rsquo;s not that you&rsquo;re doing something wrong. Nobody teaches this part.',
    turnH2: 'Dating is a skill. <em>So is love.</em>',
    turnP: 'WeDeepen is where you practice it, out loud, with expert faculty and people who are in it too. Come solo, dating, or partnered.',
    practice: [
      'Know what you&rsquo;re looking for, and say it early.',
      'Tell real interest from mixed signals.',
      'Keep your heart open without losing yourself.',
      'Ask the questions most people wait months to ask.',
    ],
    videos: 'gabby-intimacy sara-coolest-people hannah-space-for-you',
  },
  {
    slug: 'desire',
    group: 'Start Desire',
    title: 'More like roommates than lovers? | WeDeepen',
    description: 'Desire, play and real conversation, practiced live with expert faculty. Come together or on your own. 14 days free, then $99/month.',
    h1: '&ldquo;We feel more like roommates than <em>lovers.</em>&rdquo;',
    sub: 'In the beginning, desire runs on novelty. Years in, it runs on what you practice. Most of us were never shown how.',
    turnH2: 'Desire is a skill. <em>You can practice it.</em>',
    turnP: 'In live sessions, expert faculty work through members&rsquo; real questions about desire, trust and feelings. Come together, or come on your own.',
    practice: [
      'Miss each other, and reunite.',
      'See your partner through new eyes.',
      'Build something together.',
      'Ask for what you want, out loud.',
    ],
    videos: 'beth-gift gabby-intimacy matt-same-team',
  },
  {
    slug: 'fight',
    group: 'Start Same Fight',
    title: 'The same fight, again? | WeDeepen',
    description: 'Practice repair, real conversation and the skills underneath, live with expert faculty. 14 days free, then $99/month.',
    h1: '&ldquo;We keep having the <em>same fight.</em>&rdquo;',
    sub: 'Different day, same argument. It&rsquo;s not that you&rsquo;re doing something wrong. It&rsquo;s the gap between learning it and living it.',
    turnH2: 'Repair is a skill. <em>So is love.</em>',
    turnP: 'WeDeepen is a practice room, not a library: live sessions with expert faculty, real questions, and people doing the same work.',
    practice: [
      'Have hard conversations without losing the connection.',
      'Repair conflict before hurt turns into distance.',
      'Tell a rough patch from a repeating pattern.',
      'Ask one question when something stings: what part of this is mine?',
    ],
    videos: 'matt-same-team cara-11-months bo-friends-open-heart',
  },
  {
    slug: 'stay',
    group: 'Start Stay Or Go',
    title: 'Not sure whether to stay or go? | WeDeepen',
    description: 'Get clear with expert faculty and people doing the same work. No verdicts, real practice. 14 days free, then $99/month.',
    h1: '&ldquo;I don&rsquo;t know if I should <em>stay or go.</em>&rdquo;',
    sub: 'Nobody can answer that for you, and nobody here will try. What you can do is get clear, with people who&rsquo;ve been there.',
    turnH2: 'Clarity is a skill. <em>You can practice it.</em>',
    turnP: 'No attachment to outcome. Growth comes first. In live sessions, expert faculty work through members&rsquo; real questions, and you can share or just listen.',
    practice: [
      'Tell a rough patch from a repeating pattern.',
      'Notice where you&rsquo;re shrinking to make it work.',
      'Ask one question when something stings: what part of this is mine?',
      'Speak up about needs and boundaries, sooner.',
    ],
    videos: 'cara-11-months hannah-space-for-you beth-belonging',
  },
  // Added Nov 29, 2026 (René): every Meta pain-clip ad that still pointed at /membership/practice/ gets a page
  // that continues its story. Practice-page pain ads: ~$280, ~320 page loads, 0 trials (Nov 19-29).
  // Copy drafted by Claude in Christina's voice from the ads' own words; NEEDS Christina's approval before merge.
  {
    // Ads: T1 Betrayal, P19 Sweetheart Lied, T2 Three Stages
    slug: 'trust',
    group: 'Start Trust',
    title: 'Lied to once, so you armored up? | WeDeepen',
    description: 'Armor protects you. It also keeps love out. Practice taking it off, live with expert faculty and people who get it. 14 days free, then $99/month.',
    h1: '&ldquo;I got <em>lied to</em>, so I armored up.&rdquo;',
    sub: 'Armor protects you. It also keeps love out. Taking it off happens a little at a time, and it goes better with people who get it.',
    turnH2: 'Trust is a skill. <em>So is love.</em>',
    turnP: 'Most of us start out open. Then we get hurt and armor up. There&rsquo;s a third stage, and it can be learned: skilled love. WeDeepen is where you practice it, with expert faculty and people who&rsquo;ve been there. Come solo, dating, or partnered.',
    practice: [
      'Notice when the armor goes up, and what it&rsquo;s protecting.',
      'Take it off a little at a time, at your own pace.',
      'Tell a real red flag from an old hurt talking.',
      'Say what you feel without making it an accusation.',
    ],
    videos: 'justin-strangers beth-gift hannah-space-for-you',
  },
  {
    // Ads: T4 Not Chosen, T5 Choose Yourself
    slug: 'chosen',
    group: 'Start Chosen',
    title: 'Not chosen doesn&rsquo;t mean not lovable | WeDeepen',
    description: 'Practice choosing yourself, live with expert faculty and people doing the same work. Come solo, dating, or partnered. 14 days free, then $99/month.',
    h1: '&ldquo;I keep <em>not being chosen.</em>&rdquo;',
    sub: 'Not chosen doesn&rsquo;t mean not lovable. Sometimes the other person just isn&rsquo;t available. The ache is real, and you don&rsquo;t have to sit with it alone.',
    turnH2: 'Choosing yourself is a skill. <em>You can practice it.</em>',
    turnP: 'Choosing yourself invites people to rise up and meet you, or to get out of the way. Inside WeDeepen, we practice it out loud, with expert faculty and people doing the same work.',
    practice: [
      'Feel the ache without making it mean you&rsquo;re unlovable.',
      'Stop trying harder to be liked, and start choosing yourself.',
      'Say what you want early, and mean it.',
      'Tell real interest from mixed signals.',
    ],
    videos: 'hannah-space-for-you beth-belonging sara-coolest-people',
  },
  {
    // Ads: T3 Losing Yourself, T6 Willing To Break Up
    slug: 'yourself',
    group: 'Start Yourself',
    title: 'Shrinking to keep the peace? | WeDeepen',
    description: 'You can love someone fully and still keep yourself. Practice it live with expert faculty and people who&rsquo;ve been there. 14 days free, then $99/month.',
    h1: '&ldquo;I keep <em>shrinking</em> to keep the peace.&rdquo;',
    sub: 'Don&rsquo;t be too much. Don&rsquo;t say it yet. Little by little, there&rsquo;s less of you in the room. You can love someone fully and still keep yourself.',
    turnH2: 'Staying yourself in love is a skill. <em>You can practice it.</em>',
    turnP: 'Real love puts growth first. Inside WeDeepen, you practice saying the thing out loud, in a room where being &ldquo;too much&rdquo; is welcome.',
    practice: [
      'Notice where you&rsquo;re shrinking to make it work.',
      'Say the thing out loud, sooner.',
      'Tell growing from shrinking.',
      'Speak up about needs and boundaries, with kindness.',
    ],
    videos: 'bo-friends-open-heart beth-belonging cara-zoom-calls',
  },
  {
    // Ads: D2 I Love My Own Company, D3 Lived Alone, P06 Shadow Of Myself, P08 Rise Again
    slug: 'after',
    group: 'Start After',
    title: 'The relationship ended. Who are you now? | WeDeepen',
    description: 'Meet yourself again, with expert faculty and people asking the same questions. Nobody rebuilds alone here. 14 days free, then $99/month.',
    h1: '&ldquo;The relationship ended. <em>Who am I now?</em>&rdquo;',
    sub: 'After a long relationship, the Saturdays can feel very quiet. That space is where you meet yourself again, and that person is worth getting to know.',
    turnH2: 'Rising again is a practice. <em>Nobody does it alone here.</em>',
    turnP: 'Heartbreak can break you down, or it can refine you. Inside WeDeepen, you find out who you are on your own, with expert faculty and people asking the same questions. Come solo, dating, or partnered.',
    practice: [
      'Learn from what happened, without blaming yourself.',
      'Get to know who you are on your own.',
      'Build a circle of people who get it.',
      'Open your heart again, at your own pace.',
    ],
    videos: 'shailzah-friends cara-11-months gabby-intimacy',
  },
  {
    // Ads: A1 Date Your Parents, T7 Same Person, T8 Not Good At This, P18 No Laughter, P13 Studied Love
    slug: 'pattern',
    group: 'Start Pattern',
    title: 'New person, same ending? | WeDeepen',
    description: 'Patterns are learnable. Study love live with expert faculty and people doing the same work. 14 days free, then $99/month.',
    h1: '&ldquo;New person. <em>Same ending.</em>&rdquo;',
    sub: 'Most of what we do in love, we learned before we were 12. That isn&rsquo;t bad luck, and it isn&rsquo;t a life sentence. Patterns are learnable.',
    turnH2: 'Patterns are learnable. <em>So is love.</em>',
    turnP: 'You study everything else that matters to you. WeDeepen is where you study love: live sessions with expert faculty, real questions, and people who notice when you grow.',
    practice: [
      'See the pattern while it&rsquo;s happening, not months later.',
      'Notice what love sounded like growing up, and what you choose now.',
      'Practice a new move where the old one used to be.',
      'Tell a rough patch from a repeating pattern.',
    ],
    videos: 'matt-same-team justin-strangers cara-11-months',
  },
];

// Member words for the proof section, picked per page so they answer that page's pain (René, Nov 29, 2026).
// Exact words from filmed WeDeepen community testimonials (Drive: Love Immersion Testimonials), lightly trimmed (…);
// event names left out per the voice rules. Needs Christina's OK before merge.
const SLATES = {
  trust: [
    { text: 'We didn&rsquo;t know each other. One person trusted another person, and then another person trusted another person, and before you know it everybody was learning to love each other and trust each other.', who: 'Allan, WeDeepen community' },
    { text: 'I challenged myself with letting go, grounding, being open, being in connection&hellip; It was such a safe place to really, really go for it and receive all of the love that was coming at me.', who: 'Dorota, WeDeepen community' },
  ],
  chosen: [
    { text: 'There&rsquo;s this new reclamation of claiming my worth, and knowing how worthy I am to receive the rich, deep, passionate love that I&rsquo;ve longed for so long.', who: 'Hannah, WeDeepen community' },
    { text: 'Some people told me, &ldquo;You look different now. You are holding your head up high and you have so much confidence.&rdquo;', who: 'Sara, WeDeepen community' },
  ],
  yourself: [
    { text: 'I had this identity that told me I needed to be masculine and control the relationship&hellip; Now I understand that I can be me. I don&rsquo;t have to be somebody.', who: 'Bo L., WeDeepen community' },
    { text: 'A safe space to explore those concepts, in a way where I can feel seen and heard.', who: 'Matthew, WeDeepen community' },
  ],
  after: [
    { text: 'I made a shift in my dating life, where I had taken a break for quite some time&hellip; I&rsquo;ve just learned so much.', who: 'Sara, WeDeepen community' },
    { text: 'I was able to make new friendships that feel like family. I was able to learn more about myself.', who: 'Josh, WeDeepen community' },
  ],
  pattern: [
    { text: 'What were we taught, from our parents, from our grandparents, around having a healthy, romantic, sexy relationship? Nothing. In fact, we modeled the wrong things.', who: 'Rod &amp; Sujey, WeDeepen community' },
    { text: 'I learned what questions to ask myself about how things are going, so that I can make progress versus ruminating on the situation.', who: 'Josh, WeDeepen community' },
  ],
  dating: [
    { text: 'I just want to see what happens. I just want to have some fun. I just want to practice. And lo and behold, I met somebody who became very special to me.', who: 'Jamie &amp; Lauri, WeDeepen community' },
    { text: 'I made a shift in my dating life, where I had taken a break for quite some time.', who: 'Sara, WeDeepen community' },
  ],
  desire: [
    { text: 'How do we be better in our relationship even if there isn&rsquo;t anything &ldquo;wrong&rdquo;? Everything is great, and how do we make it better?', who: 'Jamie &amp; Lauri, WeDeepen community' },
    { text: 'Now we can come from this space of: how does our relationship develop even more, and how do we keep evolving?', who: 'Laurie K., WeDeepen community' },
  ],
  fight: [
    { text: 'When we get into any type of conflict, it doesn&rsquo;t really make any sense to us. So we&rsquo;re always wondering what really happened&hellip; It cleared up some of the challenges we didn&rsquo;t even know were there.', who: 'Rod &amp; Sujey, WeDeepen community' },
    { text: 'I feel like I have these tools now to cope better, so that I don&rsquo;t put that on my partner, or on myself.', who: 'Adrienne, WeDeepen community' },
  ],
  stay: [
    { text: 'We were putting so much pressure on ourselves about the long term of our relationship&hellip; Now we&rsquo;re way more relaxed.', who: 'Jamie &amp; Lauri, WeDeepen community' },
    { text: 'There was still so much uncertainty, so much pressure, and we couldn&rsquo;t figure out how to unpack that&hellip; Now I have that missing piece. So much relief.', who: 'Laurie K., WeDeepen community' },
  ],
};

const CHECKOUT = '/checkout/?price_id=368281';



// ---------------------------------------------------------------------------
// Extended pages (René, Nov 29, 2026): the short, pain-matched part stays on top (it is
// what converts), and below it the visitor can keep scrolling through the rest of
// Christina's homepage. Built from membership/b/index.html (the generated homepage copy,
// so run scripts/build-membership.mjs first): the homepage hero is replaced by the
// start sections; everything after it is the homepage as is.
// The start sections are styled by css/start-pages-scoped.css, generated below from
// css/start-pages.css with every rule scoped to .sp-top, so nothing leaks into the homepage.

function scopeCss(css) {
  const out = [];
  const scopeSel = (sel) => sel.split(',').map((x) => x.trim()).filter(Boolean).map((x) => {
    if (x === 'html') return null;
    if (x === 'body') return '.sp-top';
    if (x === 'main') return '.sp-top .sp-inner';
    if (x.startsWith('*')) return '.sp-top ' + x;
    return '.sp-top ' + x;
  }).filter(Boolean).join(', ');
  const rules = (txt) => txt.replace(/([^{}]+)\{([^{}]*)\}/g, (m, sel, body) => {
    sel = sel.trim();
    if (sel.startsWith('/*')) { const end = sel.lastIndexOf('*/'); sel = sel.slice(end + 2).trim(); }
    const scoped = scopeSel(sel);
    return scoped ? `${scoped} { ${body.trim()} }\n` : '';
  });
  css = css.replace(/\/\*[\s\S]*?\*\//g, '');
  let rest = css;
  const media = /@media[^{]+\{((?:[^{}]*\{[^{}]*\})*)\s*\}/g;
  rest = rest.replace(media, (m, inner) => { out.push(m.slice(0, m.indexOf('{') + 1) + '\n' + rules(inner) + '}'); return ''; });
  return '/* Generated by scripts/start-pages.mjs from css/start-pages.css. Do not edit. */\n'
    + rules(rest)
    + '.sp-top { padding-top: 64px; }\n'
    + '.sp-top .sp-inner { padding-bottom: 24px; }\n'
    + '.sp-top .sp-continue { text-align: center; font-size: 13px; letter-spacing: .2em; text-transform: uppercase; color: #D9B68C; padding: 8px 0 28px; margin: 0; }\n'
    + out.join('\n') + '\n';
}

function replaceOnce(html, re, to, what) {
  if (!re.test(html)) throw new Error('start-pages: could not find ' + what);
  return html.replace(re, to);
}

function extended(p, base) {
  const url = `https://wedeepen.com/membership/start/${p.slug}/`;
  let h = base;
  h = replaceOnce(h, /<!-- Generated from index\.html[^>]*-->/, '<!-- Generated by scripts/start-pages.mjs (short pain-matched top + the homepage below it). Edit the PAGES data there or index.html, then run: node scripts/build-membership.mjs && node scripts/start-pages.mjs -->', 'generated note');
  h = replaceOnce(h, /<title>[^<]*<\/title>/, `<title>${p.title}</title>`, 'title');
  h = replaceOnce(h, /<meta name="description" content="[^"]*">/, `<meta name="description" content="${p.description}">`, 'description');
  h = replaceOnce(h, /<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${url}">`, 'canonical');
  h = h.replace(/<meta property="og:url" content="[^"]*">/, `<meta property="og:url" content="${url}">`);
  h = h.replace(/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${p.title}">`);
  h = h.replace(/<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${p.description}">`);
  h = replaceOnce(h, /content_group: 'Membership B', page_variant: 'B'/, `content_group: '${p.group}', page_variant: 'start_${p.slug}'`, 'GA4 config');
  h = h.replace(/content_name: 'WeDeepen Membership B'/, `content_name: 'WeDeepen ${p.group}'`);
  h = replaceOnce(h, /<\/head>/, `  <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600&family=Playfair+Display:ital,wght@0,400;1,400&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/css/start-pages-scoped.css?v=1">
  <link rel="stylesheet" href="/css/member-videos.css?v=3">
  <script>try { (window.clarity = window.clarity || function(){(window.clarity.q = window.clarity.q || []).push(arguments)})('set', 'start_page', '${p.slug}'); } catch (e) {}</script>
</head>`, '</head>');
  // Replace the homepage hero with the short, pain-matched sections.
  const top = `<div class="sp-top"><div class="sp-inner">
${SECTIONS(p)}
    <p class="sp-continue">More about WeDeepen &darr;</p>
  </div></div>
`;
  h = replaceOnce(h, /<section id="hero"[\s\S]*?(?=\n\s*<!--[^\n]*-->\s*\n\s*<section|\n\s*<section)/, top, 'homepage hero');
  // Ad attribution: checkout links carry the visitor's utm values; utm_content prefixed "start_<slug>".
  h = replaceOnce(h, /<\/body>/, `  <script>
    (function () {
      function ga(ev, params) { try { if (typeof window.gtag === 'function') window.gtag('event', ev, params || {}); } catch (e) {} }
      try {
        var q = new URLSearchParams(location.search);
        var cnt = 'start_${p.slug}' + (q.get('utm_content') ? '_' + q.get('utm_content') : '');
        document.querySelectorAll('a[href^="/checkout/?"]').forEach(function (a) {
          var u = new URL(a.href);
          u.searchParams.set('utm_source', q.get('utm_source') || 'facebook');
          u.searchParams.set('utm_medium', q.get('utm_medium') || 'paid_social');
          u.searchParams.set('utm_campaign', q.get('utm_campaign') || 'pain_clips');
          u.searchParams.set('utm_content', cnt);
          a.href = u.toString();
        });
      } catch (e) {}
      // How far people get: the start sections, then whether they keep going into the homepage part.
      var seen = {};
      if ('IntersectionObserver' in window) {
        var io = new IntersectionObserver(function (es) {
          es.forEach(function (en) {
            var k = en.target.getAttribute('data-sp') || en.target.className.replace('sp-', '');
            if (en.isIntersecting && !seen[k]) { seen[k] = 1; ga('start_section_view', { section: k }); }
          });
        }, { threshold: 0.4 });
        document.querySelectorAll('.sp-top section').forEach(function (s) { io.observe(s); });
        var more = document.querySelector('.sp-top + section, .sp-top ~ section');
        if (more) { more.setAttribute('data-sp', 'homepage'); io.observe(more); }
      }
      document.addEventListener('click', function (e) {
        var a = e.target.closest && e.target.closest('a[data-more]');
        if (a) { ga('start_see_more'); try { clarity('event', 'start_see_more'); } catch (x) {} }
      }, true);
    })();
  </script>
</body>`, '</body>');
  return h;
}

const SECTIONS = (p) => {
  const practice = p.practice.map((t) => `          <li>${t}</li>`).join('\n');
  return `    <!-- 1. Their pain, in their words -->
    <section class="sp-hero">
      <p class="sp-kicker">What people tell us when they arrive</p>
      <h1>${p.h1}</h1>
      <p class="sp-sub">${p.sub}</p>
      <a class="sp-btn" data-cta="hero" href="${CHECKOUT}">Start my 14 free days &rarr;</a>
      <a class="sp-more" href="#turn" data-more>See how it works &darr;</a>
    </section>

    <!-- 2. The turn -->
    <section class="sp-turn" id="turn">
      <p class="sp-kicker">Love is a trainable skill</p>
      <h2>${p.turnH2}</h2>
      <p>${p.turnP}</p>
      <p class="sp-label">What you practice</p>
      <ul class="sp-list">
${practice}
      </ul>
    </section>

    <!-- 3. Proof: what changed, in their own words (matched to this page's pain), then the video row -->
    <section class="sp-proof">
      <p class="sp-kicker">In their own words</p>
      <h2>What changed for people <em>in our community</em></h2>
${SLATES[p.slug].map((q) => `      <blockquote class="sp-quote">&ldquo;${q.text}&rdquo;<cite>${q.who}</cite></blockquote>`).join('\n')}
      <p class="sp-label sp-label-c">Hear more from the community</p>
      <div class="mv-row" data-mv-grid data-mv-compact data-mv-pick="${p.videos}"></div>
      <p class="sp-rating"><span aria-hidden="true">&#9733;&#9733;&#9733;&#9733;&#9733;</span> 5.0 from 26 Google reviews</p>
    </section>

    <!-- 4. What happens when you join -->
    <section class="sp-how">
      <h2>What happens when you <em>join</em></h2>
      <div class="sp-steps">
        <div><b>Live sessions</b><span>Love Masterminds with the faculty, built around your real questions, and Integration Sessions to practice what you learned.</span></div>
        <div><b>Private member community</b><span>Ask the Experts Q&amp;A with our faculty, and private discussions on dating, sex, conflict and anything you&rsquo;re working through.</span></div>
        <div><b>Practice + recordings</b><span>A new Sunday Dare by email, and recordings of Love Masterminds held after you join.</span></div>
      </div>
      <p class="sp-note">Come live when you can, catch the recording when you can&rsquo;t. Camera off is fine, and you&rsquo;re welcome to just listen.</p>
    </section>

    <!-- 5. The offer -->
    <section class="sp-offer" id="offer">
      <h2>Come practice with us.</h2>
      <p>${TRIAL}</p>
      <a class="sp-btn" data-cta="offer" href="${CHECKOUT}">Start my 14 free days &rarr;</a>
      <details><summary>Is this therapy?</summary><p>No. It&rsquo;s expert-led coaching and practice in a community. It isn&rsquo;t a replacement for therapy, and plenty of members do both.</p></details>
      <details><summary>Do I have to share?</summary><p>No. Camera off is fine, and you&rsquo;re welcome to just listen. Share when you&rsquo;re ready.</p></details>
      <details><summary>What if I can&rsquo;t make it live?</summary><p>Love Masterminds are recorded, so you can catch them later from anywhere.</p></details>
      <details><summary>How do I cancel?</summary><p>On your own, anytime, from your billing page. We email you before your 14 free days end.</p></details>
      <p class="sp-small">Questions first? A real person answers at <a href="mailto:hello@wedeepen.com">hello@wedeepen.com</a></p>
    </section>`;
};

writeFileSync(new URL('../css/start-pages-scoped.css', import.meta.url), scopeCss(readFileSync(new URL('../css/start-pages.css', import.meta.url), 'utf8')));
const BASE = readFileSync(new URL('../membership/b/index.html', import.meta.url), 'utf8');
for (const p of PAGES) {
  const dir = new URL(`../membership/start/${p.slug}/`, import.meta.url);
  mkdirSync(dir, { recursive: true });
  writeFileSync(new URL('index.html', dir), extended(p, BASE));
  console.log(`membership/start/${p.slug}: built (extended)`);
}
