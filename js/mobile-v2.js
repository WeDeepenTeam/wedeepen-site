/*
 * mobile-v2.js: the phone layout of the homepage (and the /membership/
 * mirror). Runs only when <html> has the "m2" class, which the inline
 * snippet in <head> sets on phones / portrait tablets (< 1024px). Desktop
 * never gets the class. Styles: /css/mobile-v2.css. Sections it moves or
 * reshapes carry data-m2="..." markers in index.html; keep them.
 *
 * What it does, in page order:
 *  1. Moves "What Members Say" up under the hero; her argument follows it.
 *  2. Turns long grids into swipe rows (membership cards, faculty, gallery).
 *  3. Adds a join prompt every few screens.
 *  4. Two-line sticky join bar (weekly sessions + join) that steps aside for popups.
 *  5. Three objection answers right above the final join button.
 *  6. "Your first session" timeline right after the membership offer.
 *  7. Hero "What's included" is a button that lands on a short summary
 *     (what you get, price, join) at the top of the membership section.
 *  8. Homepage hero (Christina, Nov 5, 2026): "Love is the key. Fun is the way.",
 *     a one-line synopsis, the join button with a reassurance line, and a
 *     "What brings you to WeDeepen?" checklist that opens matching skills and
 *     a join button. The two intro paragraphs move to the top of "At a glance".
 *     Only on the homepage hero; the audience pages keep their own.
 *  9. The three usual worries answered right under the "In short" summary.
 * 10. The two argument sections (learning curve, skills) fold after their
 *     opening behind "Read more", so the offer comes sooner. Nothing deleted.
 *
 * Christina's photos and hero video are left exactly as designed (her call,
 * 2026-10-03); apart from the testimonials, her section order stays too.
 */
(function () {
  'use strict';
  var root = document.documentElement;

  // WeDeepen's own checkout on wedeepen.com since Nov 21, 2026 (was Circle's).
  var CHECKOUT = '/checkout/?price_id=368281' +
    (/^\/membership\/b\//.test(location.pathname) ? '&utm_content=membership-b' :
     /^\/membership\/dating-again\//.test(location.pathname) ? '&utm_content=membership-dating-again' :
     /^\/membership\/together\//.test(location.pathname) ? '&utm_content=membership-together' : '');
  // Audience pages (scripts/membership-segments.mjs) open the recording library from day one.
  var LIBRARY = root.getAttribute('data-recordings') === 'library';
  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function sec(name) { return $('[data-m2="' + name + '"]'); }
  function el(html) { var t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; }

  // Inner-voice options, dating and partnered lines mixed near the top (Christina, Nov 13, 2026). Draft. Each gets its own opener on the result.
  // skills = indexes into the "Build the skills" list (data-m2="build").
  var QUIZ = [
    { key: 'get-it-right', label: 'I want to get it right this time', skills: [4, 3, 7],
      lead: 'Getting it right starts with owning your part. Instead of asking &lsquo;What can I get?&rsquo;, ask &lsquo;Who do I get to become?&rsquo;' },
    { key: 'dating-again', label: 'I&rsquo;m dating again and it&rsquo;s so different now', skills: [0, 3, 4],
      lead: 'Date by the Four Pillars. Prioritize growth. Own your part. Let every feeling be welcome. Practice love with every person you meet.' },
    { key: 'same-fight', label: 'We keep having the same fight', skills: [2, 6, 3],
      lead: 'All feelings are welcome here, even the ones that started the fight. You learn to repair before hurt turns into distance.' },
    { key: 'wanted', label: 'I want to feel wanted again', skills: [1, 5, 3],
      lead: 'Desire starts in your own skin. Jump to a timeline where you know you&rsquo;re wanted.' },
    { key: 'roommates', label: 'We feel more like roommates than lovers', skills: [5, 1, 6],
      lead: 'Desire grows when you miss each other, see each other with new eyes, and build something together.' },
    { key: 'stay-go', label: 'I don&rsquo;t know if I should stay or go', skills: [3, 6, 7],
      lead: 'You&rsquo;ve probably been ruminating on this for a while. Here, you get clear enough to choose.' },
    { key: 'not-over', label: 'I&rsquo;m still not over them', skills: [4, 3, 0],
      lead: 'Heartbreak is a natural human experience. It&rsquo;s tender, and we&rsquo;ve got you.' }
  ];
  function track(name, params) { try { if (window.gtag) window.gtag('event', name, params || {}); } catch (e) {} }

  // Sales pages (/membership/...) keep Continue tappable: with nothing ticked it shows
  // "Pick one to continue" instead of ignoring the tap (René, Nov 26, 2026). The homepage keeps it locked.
  var OPEN_GO = /^\/membership\//.test(location.pathname);

  // The quiz, shared by the phone hero and the desktop hero (Christina, Nov 13, 2026).
  function buildQuiz() {
    var skillLis = sec('build') ? sec('build').querySelectorAll('ul > li') : [];
    var skillText = function (i) {
      var li = skillLis[i];
      return li ? li.textContent.replace(/^\s*0?\d+\s*/, '').trim() : '';
    };
    var quote = 'I spent years and significant resources on healing and biohacking, but the emotional breakthrough I experienced at the WeDeepen Love Immersion was on another level.';

    var quiz = el(
      '<form class="m2-quiz" novalidate>' +
        '<h2>What brings you to WeDeepen?</h2>' +
        '<p class="m2-quiz-sub">Dating, partnered, or solo. Pick all that fit.</p>' +
        '<div class="m2-quiz-opts">' +
          QUIZ.map(function (q) {
            return '<label class="m2-quiz-opt"><input type="checkbox" name="why" value="' + q.key + '"><span class="box" aria-hidden="true"></span><span class="t">' + q.label + '</span></label>';
          }).join('') +
        '</div>' +
        '<button type="submit" class="m2-quiz-go' + (OPEN_GO ? ' is-idle' : '') + '"' + (OPEN_GO ? '' : ' disabled') + '>Continue</button>' +
        (OPEN_GO ? '<p class="m2-quiz-hint" role="status" hidden>Pick one to continue</p>' : '') +
        '<div class="m2-quiz-result" hidden></div>' +
      '</form>'
    );
    var go = $('.m2-quiz-go', quiz);
    var result = $('.m2-quiz-result', quiz);
    var hint = $('.m2-quiz-hint', quiz);
    var nudged = false;
    quiz.addEventListener('change', function (e) {
      // Mark the ticked option with a class too, not only :checked in CSS, so Clarity sees the
      // change and stops logging these taps as dead/rage clicks (Nov 30, 2026).
      var opt = e.target && e.target.closest ? e.target.closest('.m2-quiz-opt') : null;
      if (opt) opt.classList.toggle('is-on', !!e.target.checked);
      var any = !!quiz.querySelector('input:checked');
      if (OPEN_GO) { go.classList.toggle('is-idle', !any); if (any && hint) hint.hidden = true; }
      else go.disabled = !any;
      // Once something is ticked, Continue turns solid. On the first tick, if Continue is below
      // the screen, bring it up: Clarity showed people ticking boxes and never seeing it.
      go.classList.toggle('is-ready', any);
      if (any && !nudged) {
        nudged = true;
        var r = go.getBoundingClientRect();
        if (r.bottom > window.innerHeight - 70) go.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    });
    quiz.addEventListener('submit', function (e) {
      e.preventDefault();
      var picked = Array.prototype.slice.call(quiz.querySelectorAll('input:checked')).map(function (i) { return i.value; });
      if (!picked.length) {
        // Sales pages: a tap before any pick says what to do instead of doing nothing.
        if (hint) {
          hint.hidden = false;
          var opts = $('.m2-quiz-opts', quiz);
          opts.classList.remove('m2-nudge'); void opts.offsetWidth; opts.classList.add('m2-nudge');
          track('quiz_empty_tap', { page: location.pathname });
        }
        return;
      }
      // The first pick (in list order) sets the opener; all picks share the skills list.
      var chosen = QUIZ.filter(function (q) { return picked.indexOf(q.key) !== -1; });
      // Take skills round-robin so every pick gets at least one line.
      var idx = [];
      for (var r = 0; r < 3; r++) chosen.forEach(function (q) {
        var n = q.skills[r];
        if (n !== undefined && idx.indexOf(n) === -1) idx.push(n);
      });
      var items = idx.slice(0, 3).map(skillText).filter(Boolean);
      result.innerHTML =
        '<p class="m2-quiz-lead">' + chosen[0].lead + '</p>' +
        // Same fight: point to the Drama Triangle feature when the page has it (Christina, Nov 19, 2026).
        (picked.indexOf('same-fight') !== -1 && document.getElementById('drama-triangle') ?
          '<a class="m2-quiz-start" href="#drama-triangle"><span>Start here</span>The Drama Triangle, with Ariana Hall &rarr;</a>' : '') +
        '<p class="m2-quiz-kicker">The skills of intimacy you&rsquo;ll learn</p>' +
        '<ul>' + items.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul>' +
        '<blockquote>&ldquo;' + quote + '&rdquo;<cite>Karolina S.</cite></blockquote>' +
        '<a data-cta="m2-quiz" href="' + CHECKOUT + '" class="btn-rose">Join WeDeepen - $99/month<span>(14-day free trial)</span></a>' +
        '<p class="m2-reassure">Cancel anytime, on your own.</p>';
      result.hidden = false;
      var start = $('.m2-quiz-start', result);
      if (start) start.addEventListener('click', function () { track('quiz_start_here', { target: 'drama-triangle', page: location.pathname }); });
      go.textContent = 'Update';
      track('quiz_complete', { choices: picked.join(','), page: location.pathname });
      result.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    return quiz;
  }


  // Desktop (1024px and up): only the hero quiz, in its own column (Christina, Nov 13, 2026).
  if (!root.classList.contains('m2')) {
    var placeQuiz = function () {
      var slot = document.getElementById('desktop-quiz-slot');
      if (slot && !slot.firstChild && window.matchMedia('(min-width: 1024px)').matches) slot.appendChild(buildQuiz());
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', placeQuiz); else placeQuiz();
    return;
  }

  function joinPrompt(key, lead, label) {
    return el(
      '<div class="m2-cta">' +
        '<p class="lead">' + lead + '</p>' +
        '<a data-cta="m2-' + key + '" href="' + CHECKOUT + '" class="btn-rose text-base !py-4">' + (label || 'Start my 14 free days') + '</a>' +
        '<p class="sub">Join today. Come to the next live session.</p>' +
      '</div>'
    );
  }

  // Three short answers to the usual worries (used above the final join button
  // and under the "In short" summary).
  function objections(extraClass) {
    return el(
      '<div class="m2-objections' + (extraClass ? ' ' + extraClass : '') + '">' +
        '<div><h3>Who is this for?</h3><p>Anyone who wants to thrive in love and get better at it. Men and women, straight and LGBTQ+, every age and stage, dating, partnered or solo. Many of our members are early adopters: optimists who believe the world is moving toward love and want to invest their time and energy in building it, starting with their own skills.</p></div>' +
        '<div><h3>Do I need to be in a relationship?</h3><p>No. It&rsquo;s for people who are dating, partnered, between relationships, or simply want a better love life.</p></div>' +
        '<div><h3>Can I share a membership with my partner?</h3><p>Yes, for now. Couples are welcome to share one membership and come to sessions together. It&rsquo;s set up under one email and one phone number, so choose whose it&rsquo;ll be.</p></div>' +
        '<div><h3>What if I can&rsquo;t make a session live?</h3><p>' + (LIBRARY ? 'Love Masterminds are recorded, and the whole library opens on your first day. Integration Sessions are live practice.' : 'Every Love Mastermind is recorded from the time you join, so you can catch it later. Integration Sessions are live practice.') + '</p></div>' +
        '<div><h3>Is this a cult or a clique?</h3><p>Not a church. Not an MLM. A culture shift: curious people practicing love together, with many teachers and no single guru or system.</p></div>' +
      '</div>'
    );
  }

  // Phones: show the start of a long section and fold the rest behind a
  // "Read more" button. Nothing is removed from the page (SEO); tapping opens it.
  function fold(section, nodes, label, after) {
    nodes = nodes.filter(Boolean);
    if (!section || !nodes.length) return;
    nodes.forEach(function (n) { n.classList.add('m2-folded'); });
    var btn = el('<button type="button" class="m2-fold-btn" aria-expanded="false">' + label + ' &darr;</button>');
    var last = after || nodes[nodes.length - 1];
    (last.tagName === 'LI' ? last.parentElement : last).insertAdjacentElement('afterend', btn);
    btn.addEventListener('click', function () {
      nodes.forEach(function (n) { n.classList.remove('m2-folded'); });
      btn.remove();
    });
  }

  // Swipe row with a hint and position dots under it.
  function swipe(grid, extraClass) {
    if (!grid) return;
    grid.classList.add('m2-swipe');
    // Keyboard users can focus the row and scroll it with the arrow keys.
    grid.setAttribute('tabindex', '0');
    grid.setAttribute('role', 'region');
    var h = grid.closest('section') && grid.closest('section').querySelector('h2');
    grid.setAttribute('aria-label', (h ? h.textContent.trim() : 'Cards') + ' (scrolls sideways)');
    if (extraClass) grid.classList.add(extraClass);
    var n = grid.children.length;
    var dots = el('<div class="m2-dots" aria-hidden="true"></div>');
    for (var i = 0; i < n; i++) dots.appendChild(document.createElement('span'));
    dots.firstChild.classList.add('on');
    var hint = el('<p class="m2-hint" aria-hidden="true">Swipe &rarr;</p>');
    grid.insertAdjacentElement('afterend', hint);
    // Tapping the hint slides the row one card (it was a dead tap, Clarity Nov 30, 2026).
    hint.style.cursor = 'pointer';
    hint.addEventListener('click', function () {
      var w = grid.firstElementChild ? grid.firstElementChild.offsetWidth + 12 : grid.clientWidth * 0.8;
      grid.scrollBy({ left: w, behavior: 'smooth' });
    });
    hint.insertAdjacentElement('afterend', dots);
    grid.addEventListener('scroll', function () {
      var w = grid.firstElementChild ? grid.firstElementChild.offsetWidth + 12 : 1;
      var at = Math.min(n - 1, Math.round(grid.scrollLeft / w));
      for (var j = 0; j < n; j++) dots.children[j].classList.toggle('on', j === at);
      if (grid.scrollLeft > 20) hint.style.visibility = 'hidden';
    }, { passive: true });
  }

  // Hero text that opens the "See what's inside" story on the checkout, like the headline
  // (inline script in index.html, Nov 27, 2026). Keeps the visitor's ad tags on the link.
  function wireStoryTap(node, joinLink, position) {
    if (!node) return;
    node.style.cursor = 'pointer';
    node.setAttribute('role', 'link');
    node.setAttribute('tabindex', '0');
    node.setAttribute('aria-label', 'See what’s inside WeDeepen');
    var go = function () {
      var u = new URL(joinLink ? joinLink.getAttribute('href') : '/checkout/?price_id=368281', location.href);
      u.searchParams.set('story', '1');
      var q = new URLSearchParams(location.search);
      ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid'].forEach(function (k) {
        if (q.get(k) && !u.searchParams.get(k)) u.searchParams.set(k, q.get(k));
      });
      track('hero_story_tap', { cta_position: position });
      try { if (typeof window.clarity === 'function') window.clarity('event', 'hero_story_tap'); } catch (e) {}
      location.href = u.toString();
    };
    node.addEventListener('click', go);
    node.addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
  }

  // 8. Homepage hero on phones (Christina, Nov 5, 2026).
  function heroV2() {
    var hero = $('#hero');
    var h1 = hero && $('h1', hero);
    if (!h1 || !/Get\s+even\s+better at love/i.test(h1.textContent)) return;
    var cta = $('a[data-cta="hero"]', hero);
    var row = cta && cta.parentElement;
    if (!row) return;
    hero.classList.add('m2-hero-v2');

    h1.innerHTML = '<span class="text-white">Get <span class="italic">even</span> better at love.<br>Have fun doing it.</span>';

    // Move the two intro paragraphs (not deleted) to the top of "At a glance".
    var intro = Array.prototype.slice.call(hero.querySelectorAll('h1 ~ p'));
    var glance = sec('glance');
    var glanceInner = glance && glance.firstElementChild;
    if (glanceInner && intro.length) {
      var box = el('<div class="m2-intro"></div>');
      intro.forEach(function (p) { box.appendChild(p); });
      // Phone-only rewrite of the two intro lines (Christina, Nov 13, 2026). Desktop keeps the originals.
      if (intro.length === 2 && /curious about how much better love/.test(intro[0].textContent)) {
        intro[0].innerHTML = 'Most people never saw love done well growing up, and most schools don&rsquo;t teach it. WeDeepen is where you learn it, with expert faculty and members committed to getting even better at love.';
        intro[1].innerHTML = 'Come solo, dating, or partnered.';
      }
      glanceInner.insertAdjacentElement('afterbegin', box);
    }

    var synopsis = el(
      '<p class="m2-synopsis">Live weekly sessions with expert faculty on dating, desire, tantra, communication and jumping timelines. Ask the experts anytime in the private community, plus a new dare every Sunday.</p>'
    );
    h1.insertAdjacentElement('afterend', synopsis);
    // The synopsis is added after the inline hero-text script in index.html has wired the headline,
    // so it never got the headline's tap action: Clarity showed it as the top dead tap on
    // /membership/practice/ (11 in 7 days, Nov 30, 2026). Same action as the headline: open the story.
    wireStoryTap(synopsis, cta, 'hero-synopsis');

    row.insertAdjacentElement('afterend', el(
      '<p class="m2-reassure">Way less than one private coaching session. Cancel anytime, on your own.</p>'
    ));

    // The secondary "See what's included" link gives way to the checklist.
    var more = $('a[href="#membership"]', row);
    if (more) more.remove();

    var quiz = buildQuiz();
    row.parentElement.insertBefore(quiz, $('.m2-reassure', hero).nextSibling);

  }

  function run() {

    heroV2();

    // At a glance on phones keeps only the intro lines (Christina, Nov 13, 2026).
    // Its heading, three-item list and "skills underneath are the same" closer
    // repeat the photo cards in What's included, so they're hidden, not deleted (SEO).
    // /membership/b/ is an exact mirror of the homepage (Christina + René, Nov 13, 2026),
    // so it gets the homepage's phone layout too. Audience pages keep the older one.
    var isHome = location.pathname === '/' || location.pathname === '/index.html' ||
      /^\/membership\/b\/(index\.html)?$/.test(location.pathname);
    var glanceSec = isHome && sec('glance');
    var glanceIn = glanceSec && glanceSec.firstElementChild;
    if (glanceIn) Array.prototype.forEach.call(glanceIn.children, function (c) {
      if (!c.classList.contains('m2-intro')) c.style.display = 'none';
    });
    if (glanceSec) glanceSec.classList.add('m2-glance-intro');

    // 1. Member proof right under the hero, as a swipe row (René). Christina's
    // opening argument (at a glance -> learning curve -> skills) follows it
    // directly, in her order; our timeline follows the membership offer.
    var hero = $('#hero');
    var build = sec('build');
    var testimonials = sec('testimonials');
    if (hero && testimonials) hero.insertAdjacentElement('afterend', testimonials);
    if (testimonials) swipe($('.grid', testimonials));

    // 6. "Your first session" right after the membership offer (René).
    var offer = $('#membership');
    if (offer) {
      var steps = el(
        '<section class="m2-steps" aria-label="Your first session">' +
          '<h2>Your <em>first session</em></h2>' +
          '<p>Here&rsquo;s what happens after you join.</p>' +
          '<ol>' +
            '<li><span class="n">1</span><h3>Join today</h3><p>It takes a couple of minutes.</p></li>' +
            '<li><span class="n">2</span><h3>Add the live sessions to your calendar</h3><p>Save the weekly virtual sessions to your calendar to join live. If you miss a Love Mastermind, watch the recording.</p></li>' +
            '<li><span class="n">3</span><h3>Show up live</h3><p>60 to 90 minutes, live and online, with the faculty and members who care about thriving in love. Between sessions, explore the private community in Circle.</p></li>' +
          '</ol>' +
        '</section>'
      );
      steps.appendChild(joinPrompt('first-tuesday', '', 'Start my 14 free days'));
      steps.querySelector('.m2-cta .lead').remove();
      steps.querySelector('.m2-cta .sub').remove();
      offer.insertAdjacentElement('afterend', steps);
    }

    // 10. Shorter path to the offer on phones: the two argument sections show
    // their opening and fold the rest behind "Read more" (René, approved by
    // Christina, 2026-10-24). Desktop shows everything as before.
    var skill = sec('skill');
    if (skill) {
      var skillPs = skill.querySelectorAll('h2 ~ p');
      var skillImg = skill.querySelector('.aspect-\\[3\\/2\\]');
      // Phones: the photo comes before "WeDeepen gives you a place..." (Christina, Nov 13, 2026).
      if (skillImg && skillPs[1]) { skillPs[1].insertAdjacentElement('beforebegin', skillImg); skillImg.style.marginBottom = '20px'; }
      fold(skill, [skillImg, skillPs[1] || null, $('.home-ledger', skill)], 'Read more', skillPs[1] || skillPs[0]);
    }
    if (build) {
      var buildItems = Array.prototype.slice.call(build.querySelectorAll('ul > li'), 3);
      var buildImg = build.querySelector('.aspect-\\[4\\/5\\]');
      fold(build, [buildImg && buildImg.parentElement].concat(buildItems), 'See all 8 skills');
    }

    // 7. "What's included" in the hero becomes a real button on phones and
    // lands on a short summary (what you get, price, join) at the top of the
    // membership section; the full cards and both plans follow (René, 2026-10-24).
    var incl = $('#membership');
    if (incl) {
      var planBtn = $('a[data-cta="membership"]', incl);
      var plansPanel = planBtn && planBtn.closest('.rounded-md');
      if (plansPanel) plansPanel.id = 'm2-plans';
      // Homepage phones (Christina, Nov 13, 2026): the plans panel opens straight on the
      // choice. Its intro paragraphs repeat the price box and the first-session steps,
      // so they're hidden (kept in the HTML); the heading names the choice.
      var plansIntro = isHome && plansPanel && $('.lg\\:col-span-5', plansPanel);
      if (plansIntro) {
        var pi = plansIntro.querySelectorAll('p');
        Array.prototype.forEach.call(pi, function (el2, i) {
          if (i === 1) el2.textContent = 'Choose monthly or annual.';
          else if (i > 1) el2.style.display = 'none';
        });
      }
      // Homepage phones (Christina, Nov 13, 2026): one pricing box. Annual becomes a line
      // under the main button and the separate plans panel is hidden (kept in the HTML).
      var annualLink = isHome && plansPanel && Array.prototype.filter.call(plansPanel.querySelectorAll('a[data-cta="membership"]'), function (a) { return /annual/i.test(a.textContent); })[0];
      var annualHref = annualLink && annualLink.getAttribute('href');
      if (annualHref) plansPanel.style.display = 'none';
      var summary = el(
        '<div class="m2-offer" id="m2-offer">' +
          (isHome ? '' : '<p class="m2-offer-kicker">In short</p>' + '<ul>') +
          (isHome ? '' :
            '<li><b>Live sessions</b><span>Masterminds, relationship workshops, bonding &amp; integration</span></li>' +
            '<li><b>Private community</b><span>Circle discussions + Ask the Experts</span></li>' +
            '<li><b>Real-world practice</b><span>Weekly Sunday Dares by email</span></li>') +
          (isHome ? '' :
            '<li><b>Member perks</b><span>Discounts with partners like MindTravel and Tantra Speed Date</span></li>' +
            '<li><b>Recordings</b><span>' + (LIBRARY ? 'The growing Love Mastermind library, from day one' : 'Every Love Mastermind from the time you join') + '</span></li>' +
          '</ul>') +
          '<p class="m2-offer-price">Your first 14 days are free. After that it&rsquo;s $99/month, our founding member rate. Cancel anytime.</p>' +
          '<a data-cta="m2-offer" href="' + CHECKOUT + '" class="btn-rose">Start my 14 free days</a>' +
          (isHome && annualHref ? '<a data-cta="m2-offer-annual" href="' + annualHref + '" class="m2-offer-more">Or go annual: $990/year, two months free &rarr;</a>'
            : (plansPanel ? '<a href="#m2-plans" class="m2-offer-more">See both plans, including annual &darr;</a>' : '')) +
        '</div>'
      );
      var inclHead = $('.text-center', incl);
      // Homepage (Christina, Nov 13, 2026): the photo cards explain what's included,
      // so the box follows them and keeps only what they don't cover, plus price and join.
      var inclCards = isHome && $('.grid.md\\:grid-cols-3', incl);
      if (inclCards) inclCards.insertAdjacentElement('afterend', summary);
      else if (inclHead) inclHead.insertAdjacentElement('afterend', summary);
      else incl.firstElementChild.insertAdjacentElement('afterbegin', summary);
      // 9. The three usual worries, answered right under the summary (René, 2026-10-24).
      summary.insertAdjacentElement('afterend', objections('m2-objections-offer'));
      // Smooth scrolls can get cut short while the page is still settling
      // (lazy images, reveals), so check where it landed and correct once.
      var jump = function (link, target) {
        if (!link || !target) return;
        link.addEventListener('click', function (e) {
          e.preventDefault();
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
          setTimeout(function () {
            var top = target.getBoundingClientRect().top;
            if (top < 60 || top > 160) target.scrollIntoView({ behavior: 'auto', block: 'start' });
          }, 900);
          try { history.replaceState(null, '', '#' + target.id); } catch (err) {}
        });
      };
      var more = $('#hero a[href="#membership"]');
      if (more) {
        more.setAttribute('href', '#m2-offer');
        more.classList.add('m2-more');
        jump(more, isHome ? incl : summary);
      }
      jump($('.m2-offer-more', summary), plansPanel);
    }

    // 2. Swipe rows.
    var membership = $('#membership');
    if (membership) swipe($('.grid.md\\:grid-cols-3', membership));
    var faculty = sec('faculty');
    if (faculty) swipe($('.grid', faculty), 'm2-swipe-narrow');
    var gallery = sec('gallery');
    if (gallery) swipe($('.grid', gallery), 'm2-swipe-gallery');
    // The calendar fills in after load (Circle feed), so swipe it once it has cards.
    var events = $('#home-events-grid');
    if (events) {
      var done = false;
      var tryEvents = function () {
        if (done || events.children.length < 2 || $('#home-events-loading', events)) return;
        done = true;
        swipe(events);
      };
      tryEvents();
      new MutationObserver(tryEvents).observe(events, { childList: true });
    }

    // 11. Lower-page order on phones (Christina, Nov 13, 2026): Faculty before the
    // calendar, then Christina, Four Pillars, the in-person spotlight and the
    // gallery, then the FAQ. Desktop keeps its order.
    var calendar = $('#calendar');
    var christinaSec = sec('christina');
    var pillarsSec = $('#four-pillars');
    var spotlight = sec('immersion');
    if (isHome && calendar && faculty) calendar.insertAdjacentElement('beforebegin', faculty);
    var after = isHome && calendar;
    [christinaSec, pillarsSec, spotlight, gallery].forEach(function (s) {
      if (after && s) { after.insertAdjacentElement('afterend', s); after = s; }
    });

    // 12. Shorter phone homepage, a two-week test (Christina, Nov 13, 2026).
    // Everything stays in the HTML (SEO); delete this block to undo.
    if (isHome) {
      // Christina: photo, first paragraph and story links; the rest behind Read more.
      if (christinaSec) {
        var cPs = christinaSec.querySelectorAll('h2 ~ p');
        var cPod = $('img[src*="podcast-artwork"]', christinaSec);
        var cPodRow = cPod && cPod.parentElement;
        var cBtns = cPodRow && cPodRow.nextElementSibling;
        fold(christinaSec, [cPs[1] || null, cPodRow, cBtns], 'Read more');
      }
      // Four Pillars: names stay, illustration and explanations fold.
      if (pillarsSec) {
        pillarsSec.classList.add('m2-pillars-compact');
        var pImg = $('img', pillarsSec);
        var pDescs = Array.prototype.slice.call(pillarsSec.querySelectorAll('h3 + p'));
        fold(pillarsSec, [pImg && pImg.parentElement].concat(pDescs), 'What each pillar means', pDescs.length ? pDescs[pDescs.length - 1].closest('.grid') : null);
      }
      // Gallery and the photo band: hidden on phones (testimonials and NYE carry the photos).
      if (gallery) gallery.style.display = 'none';
      var band = sec('photoband');
      if (band) band.style.display = 'none';
    }

    // 13. Final card on the homepage (Christina, Nov 13, 2026): the three small all-caps
    // lines under the price read as clutter on phones; two calm lines instead, and the
    // Love Immersion credit line is hidden (kept in the HTML).
    var fc = isHome && sec('finalcard');
    var fcPs = fc ? fc.querySelectorAll('.text-center.mb-9 > p') : [];
    if (fcPs.length >= 4) {
      fcPs[1].textContent = 'Or $990/year, two months free.';
      fcPs[2].textContent = 'First 14 days free, monthly or annual.';
      fcPs[1].className = fcPs[2].className = 'm2-final-line';
      fcPs[3].style.display = 'none';
    }

    // 3. Join prompts every few screens.
    if (build) build.firstElementChild.appendChild(joinPrompt('skills', 'Start building these skills this week.'));
    if (faculty) faculty.firstElementChild.appendChild(joinPrompt('faculty', 'Learn from experts like these, live and online.'));
    var pillars = $('#four-pillars');
    if (pillars) pillars.firstElementChild.appendChild(joinPrompt('pillars', 'This is what we practice together.'));

    // 5. Objections above the final join button.
    var card = sec('finalcard');
    var joinNow = card && $('a[data-cta="final-card"]', card);
    // Homepage: the worries are answered once, under the price (Christina, Nov 13, 2026).
    if (joinNow && !isHome) {
      joinNow.parentElement.insertAdjacentElement('beforebegin', objections());
    }

    // 4. Sticky bar: next session + price, hidden while a popup is open.
    var bar = $('#mobile-join-bar');
    if (bar) {
      bar.innerHTML =
        '<span class="m2-bar-next">Live sessions every week</span>' +
        '<span class="m2-bar-main">Start my 14 free days &rarr;</span>';
      var check = function () {
        var open = document.querySelector('#wd-guide.wd-open, #wd-lead-sheet.wd-open, #wd-lead-overlay.wd-open');
        bar.classList.toggle('m2-hidden', !!open);
      };
      new MutationObserver(check).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'], childList: true });
    }
  }


  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
  else run();
})();
