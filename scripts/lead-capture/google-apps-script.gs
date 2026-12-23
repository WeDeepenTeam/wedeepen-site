/**
 * WeDeepen lead capture — Google Apps Script web app.
 *
 * Paste this into an Apps Script project (standalone or bound to the sheet),
 * then deploy as a web app. Full steps: scripts/lead-capture/README.md
 *
 * Appends one row per popup submission:
 * Timestamp | First Name | Email | Cell Phone | Location | Source Page
 */

function doPost(e) {
  var p = (e && e.parameter) || {};

  // Honeypot field filled = bot. Accept silently, write nothing.
  if (p.company) {
    return json_({ ok: true });
  }

  if (!p.email || !p.firstName) {
    return json_({ ok: false, error: 'missing fields' });
  }

  var SHEET_ID = '1A34rApBJ3PAKQeEUnmy5Jak2M_KSNkYhit3oXL7yDCg'; // WeDeepen Leads
  var sheet = SpreadsheetApp.openById(SHEET_ID).getSheets()[0];
  sheet.appendRow([
    new Date(),
    String(p.firstName).slice(0, 200),
    String(p.email).slice(0, 200),
    String(p.phone || '').slice(0, 50),
    String(p.location || '').slice(0, 200),
    String(p.page || '').slice(0, 200)
  ]);

  // Email Christina about every new lead. The row above is saved even if this fails.
  try {
    var nye = String(p.page || '').indexOf('NYE INVITATION') !== -1;
    MailApp.sendEmail({
      to: 'c@wedeepen.com',
      replyTo: String(p.email).indexOf('@') > 0 ? String(p.email).slice(0, 200) : 'c@wedeepen.com',
      subject: (nye ? "New Year's invitation request: " : 'New website lead: ') + String(p.firstName).slice(0, 100),
      body: [
        'Name: ' + String(p.firstName).slice(0, 200),
        'Phone: ' + (String(p.phone || '').slice(0, 50) || '(none given)'),
        'Email: ' + String(p.email).slice(0, 200),
        'Page: ' + String(p.page || '').slice(0, 200),
        '',
        'Reply to this email to write to them directly.',
        'All leads: https://docs.google.com/spreadsheets/d/' + SHEET_ID + '/edit'
      ].join('\n')
    });
  } catch (err) { /* never block the save on the email */ }

  return json_({ ok: true });
}

// Lets you sanity-check the deployment by opening the /exec URL in a browser.
function doGet() {
  return json_({ ok: true, service: 'wedeepen-lead-capture' });
}

function json_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
