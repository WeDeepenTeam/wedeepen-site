/* WeDeepen · Text to Register (shared by /nye/ and /nye/full/)
   On phones every .ag-invite button is a plain sms: link with the message already written. On
   computers it opens a short form: name, phone, one question, optional email. Each request adds a
   row to the "WeDeepen Website Sign-ups" Google Sheet and emails r@wedeepen.com (Apps Script,
   source: scripts/lead-capture/signups-notify.gs), and also adds a row to Christina's own
   "WeDeepen Leads" sheet (google-apps-script.gs). The thank-you shows once either one
   answers ok, so one broken inbox or script never loses a request. If the save fails, the error offers email instead. */
(function () {
  var ENDPOINT = 'https://script.google.com/macros/s/AKfycbwOrt4wlG4J3zuvwmdaoakHLkv5sJB7NR_OAmlz1qNjnYQzu3QSlhscgijQHdj01Kfysw/exec';
  var LEADS_ENDPOINT = 'https://script.google.com/macros/s/AKfycbxTqMV9og1cnFzVI6KE5yLtjYcVD5C81cj0P3cPRcCJMynxIz2YsZHJ52IkvbnEo6s97Q/exec';
  var MAILTO = 'mailto:team@wedeepen.com?subject=New%20Year%27s%20at%20the%20Gatsby&body=Hi%20Christina!%20I%27d%20love%20to%20come%20to%20New%20Year%27s%20at%20the%20Gatsby.';
  var phone = window.matchMedia('(hover: none) and (pointer: coarse)').matches;
  var dlg, form, err, btn, sending = false;

  function build(mailto) {
    dlg = document.createElement('dialog');
    if (typeof dlg.showModal !== 'function') { dlg = null; return false; }
    dlg.className = 'gate inv';
    dlg.setAttribute('aria-labelledby', 'inv-h');
    dlg.innerHTML =
      '<div class="gate-in">' +
        '<button class="gate-x" type="button" aria-label="Close">×</button>' +
        '<form class="inv-form" novalidate>' +
          '<h2 id="inv-h">Text to <em>Register</em></h2>' +
          '<p class="gate-sub">Text us at <strong class="inv-num">(833) 407-0037</strong>, or leave your number and we’ll text you.</p>' +
          '<div class="inv-hp" aria-hidden="true"><input name="company" type="text" tabindex="-1" autocomplete="off"></div>' +
          '<label>Name<input name="firstname" type="text" autocomplete="name" maxlength="100" required></label>' +
          '<label>Phone<input name="phone" type="tel" inputmode="tel" autocomplete="tel" maxlength="25" required></label>' +
          '<label>What draws you to this event?<input name="want" type="text" autocomplete="off" maxlength="120"></label>' +
          '<label>Email <i>(optional)</i><input name="email" type="email" inputmode="email" autocomplete="email" maxlength="150"></label>' +
          '<p class="inv-err" role="alert"></p>' +
          '<button type="submit" class="btn">Send</button>' +
        '</form>' +
        '<div class="inv-done" tabindex="-1" hidden>' +
          '<h2>We’ve got <em>your request.</em></h2>' +
          '<p class="gate-sub">Thank you<span class="inv-name"></span>. We’ll reach out to you soon about New Year’s at the Gatsby.</p>' +
          '<p class="gate-sub">Want to talk sooner? Text us at <a href="sms:+18334070037">(833) 407-0037</a>.</p>' +
        '</div>' +
      '</div>';
    document.body.appendChild(dlg);
    form = dlg.querySelector('form');
    err = dlg.querySelector('.inv-err');
    btn = form.querySelector('.btn');
    dlg.querySelector('.gate-x').addEventListener('click', function () { dlg.close(); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
    form.addEventListener('submit', function (e) { e.preventDefault(); send(mailto); });
    return true;
  }

  function firstTouch() {
    try {
      var a = JSON.parse(localStorage.getItem('wd_first_touch') || 'null') || {};
      return {
        firstSource: a.source || '', firstMedium: a.medium || '', firstCampaign: a.campaign || '',
        firstLanding: a.landing || '', firstClickId: a.click || '',
        firstSeen: a.t ? new Date(a.t).toISOString().slice(0, 10) : ''
      };
    } catch (e) { return {}; }
  }

  function done(name) {
    dlg.querySelector('.inv-name').textContent = name ? ', ' + name.split(/\s+/)[0] : '';
    form.hidden = true;
    var box = dlg.querySelector('.inv-done');
    box.hidden = false;
    box.focus();
  }

  function send(mailto) {
    if (sending) return;
    var name = form.firstname.value.trim(), email = form.email.value.trim(), tel = form.phone.value.trim(), want = form.want.value.trim();
    err.textContent = '';
    if (form.company.value) { done(name); return; } // honeypot: bot, send nothing
    if (!name) { err.textContent = 'Please add your name.'; form.firstname.focus(); return; }
    if (tel.replace(/\D/g, '').length < 10) { err.textContent = 'Please add your phone number with area code.'; form.phone.focus(); return; }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { err.textContent = 'Please check your email address, or leave it blank.'; form.email.focus(); return; }
    var note = location.pathname + ' (NYE INVITATION REQUEST: please text them)' + (want ? ' Drawn because: ' + want : '');
    sending = true;
    btn.disabled = true;
    btn.textContent = 'Sending…';
    var stop = 'AbortController' in window ? new AbortController() : null;
    var timer = setTimeout(function () { if (stop) stop.abort(); }, 20000);
    var post = function (url, fields) {
      return fetch(url, { method: 'POST', signal: stop ? stop.signal : undefined, body: new URLSearchParams(fields) })
        .then(function (r) { return r.json(); })
        .then(function (r) { return !!(r && r.ok); })
        .catch(function () { return false; });
    };
    Promise.all([
      post(ENDPOINT, Object.assign({
        firstName: name, email: email, phone: tel,
        page: note,
        hook: 'nye-invitation', device: phone ? 'phone' : 'desktop', result: 'NYE invitation request'
      }, firstTouch())),
      post(LEADS_ENDPOINT, { // this script refuses a blank email
        firstName: name, email: email || '(none given)', phone: tel,
        page: note
      })
    ]).then(function (saved) {
      if (!saved[0] && !saved[1]) throw new Error('not saved');
      done(name);
      try {
        if (typeof window.gtag === 'function') window.gtag('event', 'generate_lead', { lead_source: 'nye_invitation' });
        if (typeof window.fbq === 'function') window.fbq('track', 'Lead', { content_name: 'NYE invitation request' });
      } catch (e) { /* tracking never blocks the request */ }
    }).catch(function () {
      err.innerHTML = 'That didn’t go through. Please try again, or <a>email us</a> and we’ll take it from there.';
      err.querySelector('a').href = mailto;
    }).then(function () {
      clearTimeout(timer);
      sending = false;
      btn.disabled = false;
      btn.textContent = 'Send';
    });
  }

  document.querySelectorAll('a.ag-invite').forEach(function (b) {
    b.addEventListener('click', function (e) {
      if (phone) { // let the sms: link open Messages
        try { if (typeof window.gtag === 'function') window.gtag('event', 'nye_text_tap'); } catch (x) { /* ignore */ }
        return;
      }
      if (!dlg && !build(MAILTO)) return;
      e.preventDefault();
      dlg.showModal();
    });
  });
})();
