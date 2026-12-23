/* WeDeepen · Request an Invitation (shared by /nye/ and /nye/full/)
   Every .ag-invite button opens a short form: name, email, optional phone. Each request adds a
   row to the "WeDeepen Website Sign-ups" Google Sheet and emails r@wedeepen.com (Apps Script,
   source: scripts/lead-capture/signups-notify.gs), and also adds a row to Christina's own
   "WeDeepen Leads" sheet (google-apps-script.gs). The thank-you shows once either one
   answers ok, so one broken inbox or script never loses a request. The buttons stay mailto links, the fallback if this script or the save fails. */
(function () {
  var ENDPOINT = 'https://script.google.com/macros/s/AKfycbwOrt4wlG4J3zuvwmdaoakHLkv5sJB7NR_OAmlz1qNjnYQzu3QSlhscgijQHdj01Kfysw/exec';
  var LEADS_ENDPOINT = 'https://script.google.com/macros/s/AKfycbxTqMV9og1cnFzVI6KE5yLtjYcVD5C81cj0P3cPRcCJMynxIz2YsZHJ52IkvbnEo6s97Q/exec';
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
          '<h2 id="inv-h">Request an <em>Invitation</em></h2>' +
          '<p class="gate-sub">Tell us where to reach you, and we’ll be in touch personally.</p>' +
          '<div class="inv-hp" aria-hidden="true"><input name="company" type="text" tabindex="-1" autocomplete="off"></div>' +
          '<label>Name<input name="firstname" type="text" autocomplete="name" maxlength="100" required></label>' +
          '<label>Email<input name="email" type="email" inputmode="email" autocomplete="email" maxlength="150" required></label>' +
          '<label>Phone <i>(optional)</i><input name="phone" type="tel" inputmode="tel" autocomplete="tel" maxlength="25"></label>' +
          '<p class="inv-err" role="alert"></p>' +
          '<button type="submit" class="btn">Send My Request</button>' +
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
    var name = form.firstname.value.trim(), email = form.email.value.trim(), tel = form.phone.value.trim();
    err.textContent = '';
    if (form.company.value) { done(name); return; } // honeypot: bot, send nothing
    if (!name) { err.textContent = 'Please add your name.'; form.firstname.focus(); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { err.textContent = 'Please add a valid email address.'; form.email.focus(); return; }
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
        page: location.pathname + ' (NYE INVITATION REQUEST: please reach out)',
        hook: 'nye-invitation', device: phone ? 'phone' : 'desktop', result: 'NYE invitation request'
      }, firstTouch())),
      post(LEADS_ENDPOINT, {
        firstName: name, email: email, phone: tel,
        page: location.pathname + ' (NYE INVITATION REQUEST: please reach out)'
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
      btn.textContent = 'Send My Request';
    });
  }

  document.querySelectorAll('a.ag-invite').forEach(function (b) {
    b.addEventListener('click', function (e) {
      if (!dlg && !build(b.href)) return;
      e.preventDefault();
      dlg.showModal();
    });
  });
})();
