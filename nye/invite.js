/* WeDeepen · Request an Invitation pop-up (shared by /nye/ and /nye/full/)
   Every .ag-invite button is a mailto link. On computers with no email app set up, a mailto
   click does nothing, so this offers Gmail, the visitor's email app, or copying the address.
   Address, subject and message are read from the button's own link: edit them there. */
(function () {
  var phone = window.matchMedia('(hover: none) and (pointer: coarse)').matches;
  var dlg, gmail, app, copy, addr;

  function build() {
    dlg = document.createElement('dialog');
    if (typeof dlg.showModal !== 'function') return false;
    dlg.className = 'gate inv';
    dlg.setAttribute('aria-labelledby', 'inv-h');
    dlg.innerHTML =
      '<div class="gate-in">' +
        '<button class="gate-x" type="button" aria-label="Close">×</button>' +
        '<p class="kick">By invitation</p>' +
        '<h2 id="inv-h">Request an <em>Invitation</em></h2>' +
        '<p class="gate-sub">Your note to Christina is already started. Choose how you’d like to send it.</p>' +
        '<div class="inv-go">' +
          '<a class="btn inv-gmail" target="_blank" rel="noopener">Open in Gmail</a>' +
          '<a class="btn inv-app">Open in my email app</a>' +
        '</div>' +
        '<p class="inv-or">Or write to us at</p>' +
        '<div class="inv-copy"><span class="inv-addr"></span><button type="button">Copy</button></div>' +
        '<p class="inv-said" role="status"></p>' +
      '</div>';
    document.body.appendChild(dlg);
    gmail = dlg.querySelector('.inv-gmail');
    app = dlg.querySelector('.inv-app');
    addr = dlg.querySelector('.inv-addr');
    copy = dlg.querySelector('.inv-copy button');
    var said = dlg.querySelector('.inv-said');
    /* phones open their own mail app reliably, and Gmail's web composer doesn't suit them */
    if (phone) gmail.remove();
    else app.classList.add('inv-two');

    dlg.querySelector('.gate-x').addEventListener('click', function () { dlg.close(); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('close', function () { said.textContent = ''; copy.textContent = 'Copy'; });

    function pick() {
      var r = document.createRange(); r.selectNodeContents(addr);
      var s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
      said.textContent = 'Address selected, ready to copy.';
    }
    copy.addEventListener('click', function () {
      if (!navigator.clipboard) return pick();
      navigator.clipboard.writeText(addr.textContent).then(function () {
        copy.textContent = 'Copied';
        said.textContent = 'Email address copied.';
      }, pick);
    });
    return true;
  }

  document.querySelectorAll('a.ag-invite').forEach(function (b) {
    b.addEventListener('click', function (e) {
      if (b.protocol !== 'mailto:') return;
      if (!dlg && !build()) return;
      e.preventDefault();
      var q = b.href.split('?'), p = new URLSearchParams(q[1] || '');
      addr.textContent = decodeURIComponent(q[0].slice(7));
      app.href = b.href;
      gmail.href = 'https://mail.google.com/mail/?view=cm&fs=1&to=' + encodeURIComponent(addr.textContent) +
        '&su=' + encodeURIComponent(p.get('subject') || '') + '&body=' + encodeURIComponent(p.get('body') || '');
      dlg.showModal();
    });
  });
})();
