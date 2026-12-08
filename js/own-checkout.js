/**
 * WeDeepen's own checkout: the card form on /checkout/ and the "You're in" page on /checkout/welcome/.
 *
 * People pay first and get their Circle account after. The page talks to the WeDeepen connector on
 * Cloudflare (WeDeepenTeam/wedeepen-google-ads-mcp, src/checkout.ts); card details go from Stripe's
 * own fields straight to Stripe and never touch this site or that server.
 *
 * If the server or Stripe can't be reached, the form is replaced by a button to Circle's checkout,
 * so a visitor can always join.
 */
(function () {
  'use strict';

  var API = 'https://api.wedeepen.com/checkout'; // our own address: some security apps (Norton Safe Web) block *.workers.dev
  // Follow-up emails for people who start but don't finish: the same MailerLite form the old "email first" step used
  // (group "Checkout started (site email step)"; its automation waits an hour and skips anyone who joined). Sent from
  // the browser because MailerLite refuses form posts from Cloudflare Workers. Never blocks the checkout.
  var FOLLOWUP_FORM = 'https://assets.mailerlite.com/jsonp/321715/forms/202397510383175548/subscribe';
  function followUp(email, name) {
    try {
      var b = new URLSearchParams();
      b.append('fields[email]', email);
      b.append('fields[name]', (name || '').trim().split(/\s+/)[0] || '');
      b.append('ml-submit', '1');
      b.append('anticsrf', 'true');
      fetch(FOLLOWUP_FORM, { method: 'POST', mode: 'no-cors', body: b, keepalive: true }).catch(function () {});
    } catch (e) {}
  }
  var CIRCLE = {
    monthly: 'https://network.wedeepen.com/checkout/wedeepen-club-membership?price_id=368281',
    yearly: 'https://network.wedeepen.com/checkout/wedeepen-club-membership?price_id=368282'
  };
  var PRICE = { monthly: 99, yearly: 990 };
  var IS_PROD = /(^|\.)wedeepen\.com$/.test(location.hostname);
  var IS_BOT = !!navigator.webdriver || /bot|crawl|spider|facebookexternalhit|meta-external|HeadlessChrome|Lighthouse/i.test(navigator.userAgent);

  // Facebook / Instagram in-app browser (Nov 27, 2026): about 6 in 10 checkout visits come from inside those apps,
  // where saved cards, Apple Pay and Google Pay don't work. Tagged on every checkout event (GA4 "browser_kind",
  // Clarity "browser_kind") so trial rates can be compared, and those visitors get a one-tap way into their phone's
  // own browser (keeps the address, so the ad's tracking tags come along; nothing typed is put in the address).
  var UA = navigator.userAgent || '';
  var IN_APP = /Instagram/i.test(UA) ? 'instagram' : (/FBAN|FBAV|FB_IAB|FB4A|FBIOS|MessengerForiOS/i.test(UA) ? 'facebook' : '');
  var BROWSER_KIND = IN_APP || 'browser';
  var IS_IOS = /iPhone|iPad|iPod/i.test(UA), IS_ANDROID = /Android/i.test(UA);
  var $ = function (id) { return document.getElementById(id); };
  var qs = new URLSearchParams(location.search);

  // Meta's browser cookies, passed to the server so its StartTrial (Conversions API) matches the ad click.
  function cookie(name) {
    var m = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
    return m ? decodeURIComponent(m[1]) : undefined;
  }

  function track(ga, meta, params, eventId) {
    if (!IS_PROD || IS_BOT) return;
    try {
      if (ga && typeof window.gtag === 'function') { params = params || {}; params.browser_kind = BROWSER_KIND; window.gtag('event', ga, params); }
      if (meta && typeof window.fbq === 'function') window.fbq('track', meta, { value: params.value, currency: 'USD', content_category: 'membership', content_name: params.plan }, eventId ? { eventID: eventId } : undefined);
    } catch (e) { /* tracking must never break checkout */ }
  }

  function api(path, body) {
    return fetch(API + path, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : undefined)
      .then(function (res) { return res.json().catch(function () { return {}; }).then(function (data) { return { ok: res.ok, status: res.status, data: data }; }); });
  }

  // The address the Circle invite goes to, shown on the welcome page so a wallet sign-up knows which inbox to check.
  // This visitor's own browser only, for this tab, removed once shown.
  function rememberEmail(email) { try { sessionStorage.setItem('wd_checkout_email', email); } catch (e) {} }

  function longDate(d) {
    return d.toLocaleDateString('en-US', { month: 'long', day: 'numeric' });
  }

  // ---------- /checkout/ ----------
  function initForm() {
    var form = $('co-form');
    var plan = (qs.get('plan') === 'yearly' || qs.get('price_id') === '368282') ? 'yearly' : 'monthly';
    var busy = false;
    var stripe, elements, paymentEl;

    // Checkout funnel (Nov 25, 2026), each step named for what the person did:
    //   1. join_click        tapped a Join button (page handlers; Meta InitiateCheckout also fires there, see checkout-tracking.js)
    //   2. checkout_open     this page loaded (story=yes when a Meta ad sent them straight to the story)
    //   3. begin_checkout    they started: typed in the email field, or tapped Apple Pay / Google Pay
    //   4. start_trial       the welcome page confirmed the trial (initWelcome)
    var story = qs.get('story') === '1' ? 'yes' : 'no';
    try { if (typeof window.clarity === 'function') window.clarity('event', 'checkout_open'); } catch (e) {}
    track('checkout_open', null, { checkout_type: 'membership', plan: plan, story: story });
    // Arrived through the in-app "Open in Safari/Chrome" button: compare with checkout_open_browser taps.
    if (qs.get('from_iab') === '1' && !IN_APP) {
      track('checkout_from_iab', null, { plan: plan });
      try { if (typeof window.clarity === 'function') window.clarity('event', 'checkout_from_iab'); } catch (e) {}
    }
    var started = false;
    function startCheckout(method) {
      if (started) return;
      started = true;
      try { if (typeof window.clarity === 'function') { window.clarity('set', 'checkout_started', method); window.clarity('event', 'checkout_started'); } } catch (e) {}
      track('begin_checkout', null, { checkout_type: 'membership', plan: plan, value: PRICE[plan], currency: 'USD', method: method, story: story });
    }

    function setPlan(p) {
      plan = p;
      $('co-sub').textContent = p === 'yearly'
        ? '$0 today. Then $990/year. Cancel anytime.'
        : '$0 today. Then $99/month. Cancel anytime.';
      $('co-fallback-link').href = CIRCLE[p];
    }
    document.querySelectorAll('input[name="plan"]').forEach(function (r) {
      r.checked = r.value === plan;
      r.addEventListener('change', function () { if (r.checked) setPlan(r.value); });
    });
    setPlan(plan);

    function fallback() {
      form.hidden = true;
      if ($('co-express')) $('co-express').hidden = true;
      $('co-fallback').hidden = false;
    }
    function alertMsg(html) { $('co-alert').innerHTML = html; if (html) $('co-alert').scrollIntoView({ block: 'center', behavior: 'smooth' }); }
    function fieldErr(name, msg) {
      var input = $('co-' + name), err = $('co-' + name + '-err');
      if (input) input.setAttribute('aria-invalid', msg ? 'true' : 'false');
      if (err) err.textContent = msg || '';
      if (msg && input) {
        try { input.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) {}
        input.focus();
      }
    }
    // Taps on a field's hint or error line did nothing (Clarity, Dec 6, 2026): a visitor pressed Continue with no
    // email, then tapped "Start with your email." about 10 times in 10 seconds (rage + dead clicks) and left.
    // Any tap inside a field's box now puts the cursor in that field, so the keyboard opens.
    Array.prototype.forEach.call(document.querySelectorAll('.co-field'), function (box) {
      var input = box.querySelector('input');
      if (!input) return;
      box.classList.add('co-field-tap');
      box.addEventListener('click', function (e) {
        var t = e.target;
        if (t === input || (t.closest && t.closest('button, a, label'))) return; // those already work on their own
        input.focus();
        track('checkout_field_tap', null, { field: (input.id || '').replace('co-', '') });
      });
    });
    var confirmedEmail = '';
    function showSuggestion(better) {
      var hint = $('co-email-hint');
      if (!hint) return;
      if (!better) { hint.textContent = "We'll send your way into the community to this address."; return; }
      hint.textContent = 'Did you mean ';
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = better;
      btn.style.cssText = 'background:none;border:0;padding:0;color:#E8C9A0;text-decoration:underline;cursor:pointer;font:inherit';
      btn.addEventListener('click', function () { $('co-email').value = better; fieldErr('email', ''); showSuggestion(''); });
      hint.appendChild(btn);
      hint.appendChild(document.createTextNode('?'));
    }
    $('co-email').addEventListener('blur', function () { showSuggestion(emailSuggestion($('co-email').value)); });
    $('co-email').addEventListener('input', function () { if ($('co-email').value.trim()) startCheckout('email'); });

    // Checks the email field; shows the error and returns false if it needs fixing.
    function checkEmail() {
      var email = $('co-email').value.trim();
      // Clarity (Nov 2026): people tapped Start on an empty form and read "valid email" as a failure, then left.
      if (!email) { fieldErr('email', 'Start with your email.'); return false; }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { fieldErr('email', 'Enter a valid email address.'); return false; }
      var better = emailSuggestion(email);
      if (better && confirmedEmail !== email) {
        confirmedEmail = email; // ask once; pressing the button again keeps what they typed
        showSuggestion(better);
        fieldErr('email', 'Please check your email: did you mean ' + better + '? Tap it above to fix it, or press the button again to keep yours.');
        return false;
      }
      return true;
    }

    // Email first (Nov 24, 2026): plan + email, then Continue opens name, phone and card.
    var step2 = $('co-step2'), next = $('co-next');
    // Stripe Link (Dec 4, 2026, Rene: "turn on link"): Link is on in Stripe and its saved cards ride on "card", but
    // Link only recognizes someone by email, and the card box doesn't ask for one (we collect it above). Handing it
    // the typed email lets returning Link users fill their card with a text code, which also works inside
    // Facebook/Instagram where saved cards and Apple Pay don't. Needs "link" in the payment types (here and on the server).
    var linkEmail = '';
    function shareEmailWithLink() {
      var email = $('co-email').value.trim();
      if (!paymentEl || email === linkEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return;
      linkEmail = email;
      try { paymentEl.update({ defaultValues: { billingDetails: { email: email } } }); } catch (e) {}
    }
    $('co-email').addEventListener('change', shareEmailWithLink);
    $('co-email').addEventListener('blur', shareEmailWithLink);

    function openStep2(focus) {
      shareEmailWithLink();
      if (!step2.hidden) return;
      step2.hidden = false;
      next.hidden = true;
      if (focus) setTimeout(function () { try { $('co-name').focus({ preventScroll: true }); } catch (e) { $('co-name').focus(); } $('co-name').scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 60);
    }
    next.addEventListener('click', function () {
      fieldErr('email', '');
      // Continue never blocks on an empty email (Dec 8, 2026, Rene: "fix it"). Clarity Dec 5-8: Continue was the most
      // tapped thing on checkout (38 taps) while the email box got 5; people pressed it expecting the next screen,
      // got "Start with your email." and left. Now it opens name, phone and card; Start still needs the email.
      if (!$('co-email').value.trim()) {
        openStep2(false);
        try { $('co-name').scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) {}
        try { if (typeof window.clarity === 'function') window.clarity('event', 'checkout_continue_no_email'); } catch (e) {}
        track('checkout_continue_no_email', null, { plan: plan });
        return;
      }
      if (!checkEmail()) return;
      startCheckout('email'); // already counted when they typed; this catches an email the browser restored
      followUpEarly();
      openStep2(true);
      try { if (typeof window.clarity === 'function') window.clarity('event', 'checkout_email_continue'); } catch (e) {}
      track('checkout_email_continue', null, { plan: plan, via: continueVia });
      continueVia = 'button';
    });

    // Keep Continue reachable once the keyboard is up (Dec 4, 2026, Rene: "assume that's the problem and fix it").
    // Clarity Dec 3-4: 18 people typed an email, only 7 pressed Continue; one typed for 2.5 minutes on the email
    // screen and never pressed it. On phones the keyboard covers the button, so:
    //  1. the keyboard's Return/Go key works as Continue,
    //  2. the button is scrolled into view above the keyboard while the email field is in use,
    //  3. closing the keyboard with a valid email moves on by itself (tracked as via: 'blur').
    var continueVia = 'button';
    var emailIn = $('co-email');
    emailIn.setAttribute('enterkeyhint', 'next');
    emailIn.addEventListener('keydown', function (e) {
      if ((e.key === 'Enter' || e.keyCode === 13) && step2.hidden) { e.preventDefault(); continueVia = 'enter'; next.click(); }
    });
    function keepNextVisible() {
      if (document.activeElement !== emailIn || !step2.hidden || next.hidden) return;
      var vv = window.visualViewport, h = vv ? vv.height : window.innerHeight, top = vv ? vv.offsetTop : 0;
      var r = next.getBoundingClientRect(), gap = 12;
      if (r.bottom > top + h - gap) window.scrollBy(0, r.bottom - (top + h) + gap);
    }
    emailIn.addEventListener('focus', function () { setTimeout(keepNextVisible, 350); });
    emailIn.addEventListener('input', keepNextVisible);
    if (window.visualViewport) window.visualViewport.addEventListener('resize', function () { setTimeout(keepNextVisible, 50); });
    emailIn.addEventListener('blur', function () {
      // wait so a tap on Continue (or on the "did you mean" fix) runs first
      setTimeout(function () {
        if (!step2.hidden || document.activeElement === emailIn) return;
        var email = emailIn.value.trim();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || emailSuggestion(email)) return;
        continueVia = 'blur';
        next.click();
      }, 300);
    });

    // Follow-up emails for everyone who types an email, not only people who get as far as the card: most leave
    // before that. The MailerLite automation waits an hour and skips anyone who started a trial. Sent once per
    // email and name, so editing a typo sends the corrected address.
    var followed = '';
    function followUpEarly() {
      if (!IS_PROD || IS_BOT) return;
      var email = $('co-email').value.trim(), name = $('co-name').value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return;
      if (followed === email + '|' + name) return;
      followed = email + '|' + name;
      followUp(email, name);
    }
    $('co-email').addEventListener('change', followUpEarly);
    $('co-name').addEventListener('change', followUpEarly);
    window.addEventListener('pagehide', followUpEarly);

    // The photo opens the full story (Clarity, Nov 2026: people tapped the photo again and again looking for more).
    // Phone back gesture closes the panel instead of leaving checkout.
    var sell = $('co-sell');
    if (sell) {
      var openedAt = 0;
      // Which member video this visitor sees: half get Cara, half get Beth, kept the same for that visitor on
      // later visits. Tagged in Clarity ("story_video", set when the story opens) and on every story event, so trial starts can be compared.
      var VIDEOS = {
        cara: { src: 'https://assets.wedeepen.com/testimonials/cara-11-months.mp4', poster: '/images/testimonials/cara-11-months.webp',
          quote: '“Eleven months in, I feel like I’m a new person.”', name: 'Cara, member' },
        beth: { src: 'https://assets.wedeepen.com/testimonials/beth-gift.mp4', poster: '/images/testimonials/beth-gift.webp',
          quote: '\u201cGive yourself this gift. Walk into a space where you can be vulnerable and also be held and seen.\u201d', name: 'Beth, Austin' }
      };
      var storyVideo = 'cara';
      try {
        storyVideo = localStorage.getItem('wd_story_video') || '';
        if (!VIDEOS[storyVideo]) { storyVideo = Math.random() < 0.5 ? 'cara' : 'beth'; localStorage.setItem('wd_story_video', storyVideo); }
      } catch (e) { storyVideo = Math.random() < 0.5 ? 'cara' : 'beth'; }
      var qv = qs.get('story_video'); if (VIDEOS[qv]) storyVideo = qv; // for previews: ?story_video=beth
      (function () {
        var fig = $('co-sell-video'), v = VIDEOS[storyVideo];
        if (!fig) return;
        fig.setAttribute('data-variant', storyVideo);
        var el = fig.querySelector('video'); el.setAttribute('poster', v.poster); el.setAttribute('src', v.src);
        fig.querySelector('.co-sell-vq').textContent = v.quote;
        fig.querySelector('.co-sell-vn').textContent = v.name;
        // Tap the picture (not the control bar) to play/pause, with a short mark so the tap visibly does something
        // (taps on this video were Clarity dead taps, Nov 2026).
        fig.style.position = 'relative';
        var mark = document.createElement('span'); mark.className = 'vt-mark'; mark.setAttribute('aria-hidden', 'true'); fig.appendChild(mark);
        var before = null, mt;
        el.addEventListener('pointerdown', function () { before = el.paused; });
        el.addEventListener('click', function (e) {
          var r = el.getBoundingClientRect();
          if (e.clientY > r.bottom - 56) return;
          var was = before === null ? el.paused : before; before = null;
          setTimeout(function () {
            if (el.paused === was) { if (el.paused) { var p = el.play(); if (p && p.catch) p.catch(function () {}); } else el.pause(); }
            mark.textContent = el.paused ? '\u275A\u275A' : '\u25B6';
            mark.classList.remove('vt-show'); void mark.offsetWidth; mark.classList.add('vt-show');
            clearTimeout(mt); mt = setTimeout(function () { mark.classList.remove('vt-show'); }, 700);
          }, 60);
        });
      })();
      var openSell = function () {
        if (!sell.hidden) return;
        sell.hidden = false;
        sell.scrollTop = 0;
        document.body.classList.add('co-sell-on');
        openedAt = Date.now();
        try { sessionStorage.setItem('wd_story_seen', storyVideo); } catch (e) {}
        try { history.pushState({ coSell: 1 }, ''); } catch (e) {}
        // tag only people who actually opened the story, so Clarity can compare Cara vs Beth among them
        try { if (typeof window.clarity === 'function') { window.clarity('set', 'story_video', storyVideo); window.clarity('event', 'checkout_story_open'); } } catch (e) {}
        track('checkout_story_open', null, { plan: plan, story_video: storyVideo });
        $('co-sell-close').focus();
      };
      var closeSell = function (fromHistory) {
        if (sell.hidden) return;
        sell.hidden = true;
        document.body.classList.remove('co-sell-on');
        var v = sell.querySelector('video'); if (v) { try { v.pause(); } catch (e) {} }
        track('checkout_story_close', null, { plan: plan, story_video: storyVideo, seconds: Math.round((Date.now() - openedAt) / 1000) });
        if (!fromHistory && history.state && history.state.coSell) { try { history.back(); } catch (e) {} }
      };
      // Visitors who tapped a page's headline to get here (?story=1 with a wedeepen.com page as referrer)
      // came to read more, not to pay. Clarity (Nov 30, 2026): one such visitor closed the story, landed on
      // the form and tapped the top corners 13 times looking for a way back. For them the first X goes
      // back to the page they came from. Story-ad visitors (no wedeepen.com referrer) are unchanged.
      var backTo = '';
      try {
        var ref = document.referrer ? new URL(document.referrer) : null;
        if (qs.get('story') === '1' && ref && ref.origin === location.origin && !/^\/checkout\//.test(ref.pathname)) backTo = ref.href;
      } catch (e) {}
      if (backTo) $('co-sell-close').setAttribute('aria-label', 'Close and go back');
      $('co-sell-open').addEventListener('click', openSell);
      $('co-sell-close').addEventListener('click', function () {
        if (backTo) {
          var dest = backTo; backTo = '';
          track('checkout_story_back', null, { plan: plan, story_video: storyVideo, seconds: Math.round((Date.now() - openedAt) / 1000) });
          try { if (typeof window.clarity === 'function') window.clarity('event', 'checkout_story_back'); } catch (e) {}
          // Two steps back (the story's own history entry, then this page) restores the page where they were.
          var left = false;
          window.addEventListener('pagehide', function () { left = true; }, { once: true });
          try { history.go(history.state && history.state.coSell ? -2 : -1); } catch (e) {}
          setTimeout(function () { if (!left) location.href = dest; }, 600);
          return;
        }
        closeSell(false); $('co-sell-open').focus();
      });
      // The member quote card on the form looked tappable (Clarity dead taps on the quote and the rating line):
      // it now opens the story at "What members say".
      var quoteCard = document.querySelector('.co-quote');
      var sellQuotes = sell.querySelector('.co-sell-quotes');
      if (quoteCard && sellQuotes) {
        quoteCard.setAttribute('role', 'button');
        quoteCard.setAttribute('tabindex', '0');
        quoteCard.setAttribute('aria-label', 'Read what members say');
        quoteCard.style.cursor = 'pointer';
        var openQuotes = function () {
          track('checkout_quote_open', null, { plan: plan });
          openSell();
          setTimeout(function () { try { sellQuotes.scrollIntoView({ block: 'start' }); } catch (e) {} }, 60);
        };
        quoteCard.addEventListener('click', openQuotes);
        quoteCard.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openQuotes(); } });
      }
      // Taps on the story's headline and intro did nothing (about 27 dead taps in Clarity, Dec 1-3, 2026):
      // they now glide down to the next part of the story.
      var hero = sell.querySelector('.co-sell-hero');
      var afterHero = hero && hero.nextElementSibling;
      if (hero && afterHero) {
        hero.classList.add('co-sell-hero-tap');
        hero.addEventListener('click', function (e) {
          if (e.target.closest('a,button,video')) return;
          track('checkout_story_hero_tap', null, { plan: plan });
          try { if (typeof window.clarity === 'function') window.clarity('event', 'checkout_story_hero_tap'); } catch (er) {}
          var bar = sell.querySelector('.co-sell-bar');
          var top = afterHero.getBoundingClientRect().top - sell.getBoundingClientRect().top + sell.scrollTop - (bar ? bar.offsetHeight : 0) - 8;
          try { sell.scrollTo({ top: top, behavior: 'smooth' }); } catch (er) { sell.scrollTop = top; }
        });
      }
      $('co-sell-start').addEventListener('click', function () {
        try { if (typeof window.clarity === 'function') window.clarity('event', 'checkout_story_start'); } catch (e) {}
        track('checkout_story_start', null, { plan: plan, story_video: storyVideo });
        closeSell(false);
        var email = $('co-email');
        email.scrollIntoView({ block: 'center', behavior: 'smooth' });
        setTimeout(function () { try { email.focus({ preventScroll: true }); } catch (e) { email.focus(); } }, 350);
      });
      window.addEventListener('popstate', function () { if (!sell.hidden) closeSell(true); });

      // ?story=1 opens the story on arrival. For the Meta test (Nov 24, 2026): one copy of the best ad
      // ("A video can't hear you") goes straight here instead of /membership/practice/, so cold visitors see
      // the short story first. Its Start button and X both land on the form. Normal visitors are never affected.
      if (qs.get('story') === '1') {
        try { if (typeof window.clarity === 'function') window.clarity('set', 'story_auto', '1'); } catch (e) {}
        openSell();
      }
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !sell.hidden) closeSell(false); });
    }
    function setBusy(b) {
      busy = b;
      $('co-submit').disabled = b;
      $('co-submit').textContent = b ? 'One moment…' : 'Start my 14 free days';
    }

    $('co-code-toggle').addEventListener('click', function () {
      $('co-code-field').hidden = false;
      this.hidden = true;
      $('co-promo').focus();
    });

    // Keep what the visitor typed. Facebook's and Instagram's in-app browsers often reload the page when someone
    // switches apps (to find their card or check their email), which wiped the form: Clarity showed people pressing
    // Start on an empty form and getting "Enter a valid email address". Stored only in this visitor's own browser,
    // kept 24 hours, cleared once the trial starts. Never the card: Stripe's fields are not ours to read.
    var DRAFT_KEY = 'wd_checkout_draft';
    var DRAFT_FIELDS = ['email', 'name', 'phone', 'promo'];
    var draftDone = false;
    function saveDraft() {
      if (draftDone) return;
      try {
        var d = { t: Date.now(), plan: plan };
        DRAFT_FIELDS.forEach(function (n) { d[n] = $('co-' + n).value; });
        localStorage.setItem(DRAFT_KEY, JSON.stringify(d));
      } catch (e) {}
    }
    function clearDraft() { draftDone = true; try { localStorage.removeItem(DRAFT_KEY); } catch (e) {} }
    // Arrived from the Facebook/Instagram "Open in Safari/Chrome" button: fill in what they typed there
    // (the inline script at the top of checkout/index.html took it out of the address first). Dec 3, 2026.
    try {
      var hand = sessionStorage.getItem('wd_iab_handoff');
      if (hand) {
        sessionStorage.removeItem('wd_iab_handoff');
        var hd = JSON.parse(decodeURIComponent(escape(atob(hand.replace(/-/g, '+').replace(/_/g, '/')))));
        if (hd && typeof hd === 'object') {
          var cur = {}; try { cur = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null') || {}; } catch (e) {}
          var merged = { t: Date.now(), plan: plan };
          DRAFT_FIELDS.forEach(function (n) { merged[n] = (typeof hd[n] === 'string' && hd[n]) ? hd[n].slice(0, 200) : (cur[n] || ''); });
          localStorage.setItem(DRAFT_KEY, JSON.stringify(merged));
          track('checkout_iab_handoff', null, { plan: plan, fields: DRAFT_FIELDS.filter(function (n) { return hd[n]; }).join(',') });
        }
      }
    } catch (e) {}
    try {
      var saved = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null');
      if (saved && Date.now() - saved.t < 86400000) {
        DRAFT_FIELDS.forEach(function (n) {
          var el = $('co-' + n);
          if (el && !el.value && saved[n]) el.value = saved[n];
        });
        if (saved.promo) { $('co-code-field').hidden = false; $('co-code-toggle').hidden = true; }
        // the link they came in on decides the plan; a saved choice only fills in when the link names none
        if (!qs.get('plan') && !qs.get('price_id') && (saved.plan === 'yearly' || saved.plan === 'monthly')) {
          document.querySelectorAll('input[name="plan"]').forEach(function (r) { r.checked = r.value === saved.plan; });
          setPlan(saved.plan);
        }
        // came back after already getting past the email step: open it straight away
        if ((saved.name || saved.phone || qs.get('from_iab') === '1') && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test($('co-email').value.trim())) openStep2(false);
      } else if (saved) localStorage.removeItem(DRAFT_KEY);
    } catch (e) {}
    DRAFT_FIELDS.forEach(function (n) { $('co-' + n).addEventListener('input', saveDraft); });
    document.querySelectorAll('input[name="plan"]').forEach(function (r) { r.addEventListener('change', saveDraft); });
    // phones fire pagehide/visibilitychange when the visitor leaves the app; autofill may skip the input event
    window.addEventListener('pagehide', saveDraft);
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') saveDraft(); });

    api('/config').then(function (r) {
      if (!r.ok || !r.data.publishableKey || typeof window.Stripe !== 'function') return fallback();
      var days = r.data.trialDays || 14;
      var first = new Date(Date.now() + days * 86400000);
      document.querySelectorAll('[data-charge-date]').forEach(function (el) { el.textContent = longDate(first); });
      stripe = window.Stripe(r.data.publishableKey);
      elements = stripe.elements({
        mode: 'setup',
        currency: 'usd',
        // Card and Link (Dec 4, 2026, Rene: "turn on link"). Must match the server's list (connector src/checkout.ts).
        paymentMethodTypes: ['card', 'link'],
        fonts: [{ cssSrc: 'https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600&display=swap' }],
        appearance: {
          theme: 'night',
          variables: {
            colorPrimary: '#C9A277', colorBackground: '#201519', colorText: '#FFFFFF', colorTextSecondary: '#EBDFE3',
            colorTextPlaceholder: '#A8959C', colorDanger: '#FFB3C1', fontFamily: '"DM Sans", system-ui, sans-serif',
            fontSizeBase: '16px', borderRadius: '12px', spacingUnit: '4px'
          },
          rules: { '.Input': { border: '1px solid #6B4A55', boxShadow: 'none' }, '.Tab': { border: '1px solid #6B4A55' } }
        }
      });
      var payment = paymentEl = elements.create('payment', {
        layout: { type: 'tabs' },
        fields: { billingDetails: { name: 'never', email: 'never', phone: 'never' } }
      });
      payment.on('loaderror', fallback);
      payment.mount('#co-payment');
      payment.on('ready', shareEmailWithLink);
      mountExpress();
    }).catch(fallback);

    // Apple Pay / Google Pay above the email field (Nov 25, 2026). Join taps reach this page but almost nobody types an
    // email, so a phone with a wallet can start the trial in one tap: email, name and phone come from the wallet, the
    // card is saved for after the 14 days, nothing is charged today. Same server calls as the form (/start, then
    // confirmSetup and /checkout/welcome/). Shown only where the browser has a wallet ready; everyone else sees the form
    // as before. If the wallet leaves something out (often the phone), the form opens with what it gave, filled in.
    function mountExpress() {
      var box = $('co-express');
      if (!box) return;
      var express;
      try {
        express = elements.create('expressCheckout', {
          buttonType: { applePay: 'subscribe', googlePay: 'subscribe' },
          buttonTheme: { applePay: 'white', googlePay: 'white' },
          buttonHeight: 52,
          paymentMethods: { applePay: 'auto', googlePay: 'auto', link: 'never', paypal: 'never', amazonPay: 'never', klarna: 'never' },
          layout: { maxColumns: 1, maxRows: 2, overflow: 'never' }
        });
      } catch (e) { return; }
      express.on('ready', function (ev) {
        if (!ev.availablePaymentMethods) return; // no wallet on this device: keep the email form as the only way in
        box.hidden = false;
        try { if (typeof window.clarity === 'function') window.clarity('set', 'express_shown', '1'); } catch (e) {}
      });
      express.on('click', function (ev) {
        if (busy) return;
        try { if (typeof window.clarity === 'function') window.clarity('event', 'checkout_express_click'); } catch (e) {}
        track('checkout_express_click', null, { plan: plan, wallet: ev.expressPaymentType });
        startCheckout(ev.expressPaymentType || 'wallet');
        ev.resolve({ emailRequired: true, phoneNumberRequired: true });
      });
      express.on('confirm', function (ev) {
        var bd = ev.billingDetails || {};
        // The email is how they get into Circle (the invite goes there). If they already typed one on this page, that is
        // the address they chose for the community, so it wins over the wallet's; otherwise the wallet's email is used.
        var typed = $('co-email').value.trim();
        var email = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(typed) ? typed : String(bd.email || '').trim();
        var name = String(bd.name || '').trim();
        var phone = String(bd.phone || '').trim();
        // Keep what the wallet gave in the form, so a fallback to the form (or a reload) starts from it
        if (email) $('co-email').value = email;
        if (name) $('co-name').value = name;
        if (phone) $('co-phone').value = phone;
        saveDraft();
        function toForm(field, msg) {
          try { ev.paymentFailed({ reason: 'fail' }); } catch (e) {}
          setBusy(false);
          openStep2(false);
          if (field) fieldErr(field, msg);
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return toForm('email', 'Enter your email to continue.');
        if (name.length < 2) return toForm('name', 'Enter your first and last name.');
        if (phone.replace(/\D/g, '').length < 10) return toForm('phone', 'Enter a mobile number with its area code. We text session reminders.');

        setBusy(true);
        alertMsg('');
        var seenStory = ''; try { seenStory = sessionStorage.getItem('wd_story_seen') || ''; } catch (e) {}
        var info = { plan: plan, value: PRICE[plan], currency: 'USD', payment_type: ev.expressPaymentType };
        if (seenStory) info.story_video = seenStory;
        track('add_payment_info', null, info);

        var utm = {};
        qs.forEach(function (v, k) { if (/^utm_/.test(k)) utm[k] = v; });
        // Tags from the ad or post that first brought them (js/checkout-tracking.js keeps them).
        var src = window.wdSource ? window.wdSource(utm) : { utm: utm };
        var promo = $('co-promo').value.trim();

        elements.submit().then(function (r) {
          if (r.error) throw { shown: r.error.message };
          return api('/start', { email: email, name: name, phone: phone, plan: plan, promo: promo || undefined, utm: src.utm, source: src.source, fbp: cookie('_fbp'), fbc: cookie('_fbc') });
        }).then(function (r) {
          if (r.ok) { followUp(email, name); return r.data; }
          if (r.status === 409) throw { stage: 'start_409', shown: 'It looks like you\'re already a member. <a href="https://network.wedeepen.com/c/member-s-calendar">Log in here</a>, or write to the team at <a href="mailto:team@wedeepen.com">team@wedeepen.com</a>.' };
          if (r.status === 400 && r.data.field) throw { field: r.data.field, shown: r.data.message || 'Please check this.' };
          if (r.status === 429) throw { shown: 'That\'s a lot of tries in a short time. Please wait a little and try again.' };
          throw { fallback: true };
        }).then(function (data) {
          return stripe.confirmSetup({
            elements: elements,
            clientSecret: data.clientSecret,
            redirect: 'if_required',
            confirmParams: { return_url: location.origin + '/checkout/welcome/?plan=' + plan }
          });
        }).then(function (r) {
          if (r.error) throw { shown: r.error.message || 'That didn\'t go through. Please try again, or use a card below.' };
          clearDraft();
          rememberEmail(email);
          location.href = '/checkout/welcome/?plan=' + plan + '&setup_intent=' + encodeURIComponent(r.setupIntent.id) + '&redirect_status=' + r.setupIntent.status;
        }).catch(function (err) {
          try { ev.paymentFailed({ reason: 'fail' }); } catch (e) {}
          setBusy(false);
          if (err && err.fallback) return fallback();
          if (err && err.field) { openStep2(false); return fieldErr(err.field, err.shown); }
          openStep2(false);
          if (err && typeof err.shown === 'string') return alertMsg(err.shown);
          alertMsg('Something went wrong on our side and you have not been charged. Please try again, or write to the team at <a href="mailto:team@wedeepen.com">team@wedeepen.com</a>.');
        });
      });
      express.on('loaderror', function () { box.hidden = true; });
      express.mount('#co-express-el');
    }

    // Why a Start tap didn't start a trial. Clarity hides the card form, so without this a visitor can tap Start
    // six times and we never learn what stopped them (Clarity, Dec 3, 2026). Codes only: never what they typed.
    // A card problem (Dec 4, 2026): say what's wrong next to the button, then put them back in the card box. Inside
    // Facebook / Instagram, also point at the "Finish in Safari/Chrome" offer right under the card box, where typing
    // a card is hardest and Apple Pay / saved cards aren't available.
    function cardTrouble(msg) {
      alertMsg(msg || 'Please check your card details.');
      setTimeout(function () {
        var pay = $('co-payment');
        if (pay) pay.scrollIntoView({ block: 'center', behavior: 'smooth' });
        try { if (paymentEl) paymentEl.focus(); } catch (e) {}
        var offer = $('co-iab-pay');
        if (offer && !offer.hidden) { offer.classList.remove('is-nudge'); void offer.offsetWidth; offer.classList.add('is-nudge'); }
      }, 600);
    }

    // Taps on the heading and price line did nothing (Clarity, Dec 3, 2026): take them to the first empty field.
    var head = document.querySelector('.co-head');
    if (head) {
      head.classList.add('co-head-tap');
      head.addEventListener('click', function () {
        track('checkout_head_tap', null, { plan: plan });
        var order = $('co-step2') && !$('co-step2').hidden ? ['email', 'name', 'phone'] : ['email'];
        for (var i = 0; i < order.length; i++) {
          var el = $('co-' + order[i]);
          if (el && !el.value.trim()) { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); el.focus(); return; }
        }
        var pay = $('co-payment');
        if (pay) pay.scrollIntoView({ block: 'center', behavior: 'smooth' });
      });
    }

    var submitTries = 0;
    function reportSubmitError(stage, code, decline) {
      submitTries++;
      var p = { plan: plan, stage: stage, error_code: String(code || 'none').slice(0, 60), attempt: submitTries };
      if (decline) p.decline_code = String(decline).slice(0, 60);
      track('checkout_card_error', null, p);
      try {
        if (typeof window.clarity === 'function') {
          window.clarity('set', 'checkout_error', stage + ':' + p.error_code);
          window.clarity('event', 'checkout_card_error');
        }
      } catch (e) {}
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      // Enter in the email field while step 2 is closed means Continue
      if (step2.hidden) { next.click(); return; }
      if (busy || !stripe) return;
      alertMsg('');
      ['email', 'name', 'phone', 'promo'].forEach(function (n) { fieldErr(n, ''); });

      var email = $('co-email').value.trim();
      var name = $('co-name').value.trim();
      var phone = $('co-phone').value.trim();
      var promo = $('co-promo').value.trim();
      if (!checkEmail()) return reportSubmitError('form', 'email');
      if (name.length < 2) { reportSubmitError('form', 'name'); return fieldErr('name', 'Enter your first and last name.'); }
      if (phone.replace(/\D/g, '').length < 10) { reportSubmitError('form', 'phone'); return fieldErr('phone', 'Enter a mobile number with its area code.'); }

      setBusy(true);
      var seenStory = ''; try { seenStory = sessionStorage.getItem('wd_story_seen') || ''; } catch (e) {}
      track('add_payment_info', null, seenStory ? { plan: plan, value: PRICE[plan], currency: 'USD', story_video: seenStory } : { plan: plan, value: PRICE[plan], currency: 'USD' });

      var utm = {};
      qs.forEach(function (v, k) { if (/^utm_/.test(k)) utm[k] = v; });
      var src = window.wdSource ? window.wdSource(utm) : { utm: utm };

      elements.submit().then(function (r) {
        if (r.error) throw { shown: r.error.message, stage: 'card_check', code: r.error.code || r.error.type };
        return api('/start', { email: email, name: name, phone: phone, plan: plan, promo: promo || undefined, utm: src.utm, source: src.source, fbp: cookie('_fbp'), fbc: cookie('_fbc') });
      }).then(function (r) {
        if (r.ok) { followUp(email, name); return r.data; }
        if (r.status === 409) throw { stage: 'start_409', shown: 'It looks like you\'re already a member. <a href="https://network.wedeepen.com/c/member-s-calendar">Log in here</a>, or write to the team at <a href="mailto:team@wedeepen.com">team@wedeepen.com</a>.' };
        if (r.status === 400 && r.data.field) { fieldErr(r.data.field, r.data.message || 'Please check this.'); throw { shown: '', stage: 'start_400', code: r.data.field }; }
        if (r.status === 429) throw { stage: 'start_429', shown: 'That\'s a lot of tries in a short time. Please wait a little and try again.' };
        throw { fallback: true, stage: 'start_' + r.status };
      }).then(function (data) {
        return stripe.confirmSetup({
          elements: elements,
          clientSecret: data.clientSecret,
          redirect: 'if_required',
          confirmParams: {
            return_url: location.origin + '/checkout/welcome/?plan=' + plan,
            payment_method_data: { billing_details: { name: name, email: email, phone: phone } }
          }
        });
      }).then(function (r) {
        if (r.error) throw { shown: r.error.message || 'Your card was not accepted. Please try another card.', stage: 'card_confirm', code: r.error.code || r.error.type, decline: r.error.decline_code };
        clearDraft();
        rememberEmail(email);
        location.href = '/checkout/welcome/?plan=' + plan + '&setup_intent=' + encodeURIComponent(r.setupIntent.id) + '&redirect_status=' + r.setupIntent.status;
      }).catch(function (err) {
        setBusy(false);
        reportSubmitError(err && err.stage ? err.stage : 'unknown', err && err.code, err && err.decline);
        if (err && err.fallback) return fallback();
        if (err && (err.stage === 'card_check' || err.stage === 'card_confirm')) return cardTrouble(err.shown);
        if (err && typeof err.shown === 'string') return alertMsg(err.shown);
        alertMsg('Something went wrong on our side and you have not been charged. Please try again, or write to the team at <a href="mailto:team@wedeepen.com">team@wedeepen.com</a>.');
      });
    });
  }

  // ---------- /checkout/welcome/ ----------
  function initWelcome() {
    var id = qs.get('setup_intent') || '';
    var plan = qs.get('plan') === 'yearly' ? 'yearly' : 'monthly';
    function show(which) {
      ['co-w-loading', 'co-w-ok', 'co-w-back', 'co-w-pending', 'co-w-problem'].forEach(function (x) { $(x).hidden = x !== which; });
    }
    if (!/^seti_/.test(id) || (qs.get('redirect_status') && qs.get('redirect_status') !== 'succeeded')) return show('co-w-problem');

    api('/complete', { setup_intent: id }).then(function (r) {
      if (!r.ok) return show('co-w-problem');
      try { localStorage.removeItem('wd_checkout_draft'); } catch (e) {} // the checkout form's saved draft
      if (r.data.firstName) {
        $('co-w-name').textContent = ', ' + r.data.firstName;
        document.querySelectorAll('.co-w-name2').forEach(function (el) { el.textContent = ', ' + r.data.firstName; });
      }
      if (r.data.trialEnd) {
        var d = longDate(new Date(r.data.trialEnd * 1000));
        document.querySelectorAll('.co-w-date').forEach(function (el) { el.textContent = d; });
      }
      document.querySelectorAll('.co-w-price').forEach(function (el) { el.textContent = r.data.plan === 'yearly' ? '$990' : '$99'; });
      try {
        var sentTo = sessionStorage.getItem('wd_checkout_email') || '';
        if (sentTo) {
          document.querySelectorAll('.co-w-email').forEach(function (el) { el.textContent = sentTo; });
          document.querySelectorAll('.co-w-sentto').forEach(function (el) { el.hidden = false; });
          sessionStorage.removeItem('wd_checkout_email');
        }
      } catch (e) {}
      // reactivating: their Circle account had been removed; the team reopens it by hand (Circle's API can't).
      show(r.data.reactivating ? 'co-w-back' : r.data.access ? 'co-w-ok' : 'co-w-pending');
      var key = 'wd-trial-' + id;
      var seen = false;
      try { seen = !!sessionStorage.getItem(key); sessionStorage.setItem(key, '1'); } catch (e) { /* private mode */ }
      // Same event id as the server's Conversions API event, so Meta counts the trial once.
      if (!seen) track('start_trial', 'StartTrial', { plan: r.data.plan || plan, value: PRICE[r.data.plan || plan], currency: 'USD' }, 'trial_' + id);
      // The trial also counts as a Purchase, so ads that optimize for Purchase (Meta and Google) get credit for it.
      // Members from this checkout never reach Circle's paywall, so Circle's own Purchase never fires for them.
      // Meta: same event id as the server's Conversions API Purchase, so it is counted once.
      // Google Ads: the "Purchase" conversion, deduped by the SetupIntent id. No GA4 purchase, so Google counts it once.
      if (!seen) purchase(r.data.plan || plan, id);
    }).catch(function () { show('co-w-problem'); });
  }

  var ADS_PURCHASE = 'AW-18481553095/W63lCM737YkdEMe92OxE';
  function purchase(p, id) {
    if (!IS_PROD || IS_BOT) return;
    try {
      if (typeof window.fbq === 'function') window.fbq('track', 'Purchase', { value: PRICE[p], currency: 'USD', content_category: 'membership', content_name: p }, { eventID: 'purchase_' + id });
      if (typeof window.gtag === 'function') window.gtag('event', 'conversion', { send_to: ADS_PURCHASE, value: PRICE[p], currency: 'USD', transaction_id: id });
    } catch (e) { /* tracking must never break checkout */ }
  }


  // Common email-domain typos (gmial.com, hotmial.com, .con ...). A mistyped address means the person pays but never
  // gets the invitation, so we suggest the likely fix and ask once before submitting.
  var DOMAINS = ['gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com', 'icloud.com', 'aol.com', 'live.com', 'msn.com', 'me.com', 'mac.com', 'comcast.net', 'protonmail.com', 'proton.me', 'mail.com', 'gmx.com', 'hey.com', 'att.net', 'verizon.net', 'sbcglobal.net', 'ymail.com'];
  function editDistance(a, b) {
    var d = [], i, j;
    for (i = 0; i <= a.length; i++) d[i] = [i];
    for (j = 0; j <= b.length; j++) d[0][j] = j;
    for (i = 1; i <= a.length; i++) for (j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[a.length][b.length];
  }
  function emailSuggestion(email) {
    var m = /^([^\s@]+)@([^\s@]+)$/.exec((email || '').trim().toLowerCase());
    if (!m) return '';
    var domain = m[2].replace(/\.(con|cmo|ocm|vom|comm|om)$/, '.com');
    if (DOMAINS.indexOf(m[2]) >= 0) return '';
    var best = '', bestD = 3;
    DOMAINS.forEach(function (d) { var x = editDistance(domain, d); if (x < bestD) { bestD = x; best = d; } });
    if (!best && domain !== m[2] && /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(domain)) best = domain; // only the .con -> .com fix
    if (!best || best === m[2]) return '';
    return m[1] + '@' + best;
  }

  if ($('co-form')) initForm();
  if ($('co-w-loading')) initWelcome();

  // In-app browser: tag the visit and offer the phone's own browser.
  (function () {
    try { if (typeof window.clarity === 'function') window.clarity('set', 'browser_kind', BROWSER_KIND); } catch (e) {}
    var box = $('co-iab');
    if (!IN_APP || !box || (!IS_IOS && !IS_ANDROID)) return;
    track('checkout_in_app_view', null, { app: IN_APP });
    var btn = $('co-iab-open'), help = $('co-iab-help');
    btn.textContent = IS_IOS ? 'Open in Safari' : 'Open in Chrome';
    $('co-iab-wallet').textContent = IS_IOS ? 'Apple Pay' : 'Google Pay';
    box.hidden = false;
    // The same offer again under the card box (Dec 4, 2026), with its own button and help line.
    var pay = $('co-iab-pay');
    var buttons = [btn], helps = [help];
    if (pay) {
      pay.querySelectorAll('[data-iab-app]').forEach(function (el) { el.textContent = IN_APP === 'instagram' ? 'Instagram' : 'Facebook'; });
      pay.querySelectorAll('[data-iab-browser]').forEach(function (el) { el.textContent = IS_IOS ? 'Safari' : 'Chrome'; });
      pay.querySelectorAll('[data-iab-wallet]').forEach(function (el) { el.textContent = IS_IOS ? 'Apple Pay' : 'Google Pay'; });
      var payBtn = pay.querySelector('[data-iab-open]');
      payBtn.textContent = IS_IOS ? 'Finish in Safari' : 'Finish in Chrome';
      payBtn.setAttribute('data-where', 'card');
      buttons.push(payBtn); helps.push(pay.querySelector('[data-iab-help]'));
      pay.hidden = false;
    }
    buttons.forEach(function (b) { b.addEventListener('click', openBrowser); });
    function openBrowser(e) {
      var where = (e.currentTarget && e.currentTarget.getAttribute('data-where')) || 'top';
      e.preventDefault();
      track('checkout_open_browser', null, { app: IN_APP, where: where });
      try { if (typeof window.clarity === 'function') { window.clarity('event', 'checkout_open_browser'); window.clarity('set', 'open_browser_from', where); } } catch (er) {}
      // from_iab=1 marks the copy that opens in the phone's browser, so GA4 can count how many taps
      // actually arrive there (Clarity can't follow a visitor across browsers; Nov 30, 2026).
      var u = new URL(location.href); u.searchParams.set('from_iab', '1'); u.hash = '';
      // Bring along what they already typed, so they don't start over in Safari/Chrome (Clarity, Dec 3, 2026:
      // visitors arriving there left within seconds). It rides in the wdf= part of the address, which the
      // page removes before any analytics load. iPhone: after # (never sent to any server). Android's
      // Chrome hand-off can't carry a #, so there it goes in the query. Never the card.
      var hand = '';
      try {
        var hd = {}, any = false;
        ['email', 'name', 'phone'].forEach(function (n) { var el = $('co-' + n); var v = el ? el.value.trim() : ''; if (v) { hd[n] = v; any = true; } });
        if (any) hand = btoa(unescape(encodeURIComponent(JSON.stringify(hd)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
      } catch (er) { hand = ''; }
      if (hand && IS_ANDROID) u.searchParams.set('wdf', hand);
      if (hand && IS_IOS) u.hash = 'wdf=' + hand;
      var href = u.toString();
      var target = IS_IOS ? 'x-safari-' + href
        : 'intent://' + u.host + u.pathname + u.search + '#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=' + encodeURIComponent(href) + ';end';
      var left = false;
      var onHide = function () { left = true; };
      document.addEventListener('visibilitychange', onHide, { once: true });
      location.href = target;
      // Older phones ignore the jump: then say how to do it by hand. On Android the help shows at once
      // (a Clarity recording showed three taps on Open in Chrome and no visible result, Nov 30, 2026).
      var myHelp = helps[buttons.indexOf(e.currentTarget)] || help;
      if (IS_ANDROID && myHelp) myHelp.hidden = false;
      setTimeout(function () { if (!left && !document.hidden && myHelp) myHelp.hidden = false; }, 1500);
    }
  })();
})();
