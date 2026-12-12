/**
 * Registration endpoint for the Spring 2027 retreat site.
 * The static site (GitHub Pages) POSTs JSON here; each registration becomes one row in the bound Google Sheet.
 */

// Optional: organizer email that receives a notification for each registration. Leave empty to disable.
var NOTIFY_EMAIL = '';

var SHEET_NAME = 'Registrations';
var HEADERS = [
  'Timestamp', 'Full name', 'Dharma name', 'Email', 'Phone', 'City',
  'Adults', 'Children', 'Children ages', 'Attendance', 'Days', 'Travel',
  'Sleeping', 'Experience', 'Diet / allergies', 'Health notes', 'Message'
];

/** Health check, opened when someone visits the endpoint URL in a browser. */
function doGet() {
  return json_({ ok: true, service: 'registration' });
}

function doPost(e) {
  try {
    var d = JSON.parse(e.postData.contents);
    return json_(handleRegistration_(d));
  } catch (err) {
    return json_({ ok: false, error: 'bad_request' });
  }
}

/** Run once from the editor to grant permissions and create the header row. */
function setup() {
  getSheet_();
  Logger.log('Ready. Spreadsheet: ' + SpreadsheetApp.getActiveSpreadsheet().getUrl());
}

function handleRegistration_(d) {
  d = d || {};
  // Honeypot: real visitors never fill this hidden field. Pretend success so bots learn nothing.
  if (d.website) return { ok: true };

  var name = clean_(d.name, 120), email = clean_(d.email, 160), phone = clean_(d.phone, 60);
  var rawAdults = parseInt(d.adults, 10);
  if (!name) return { ok: false, error: 'name_required' };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: 'email_invalid' };
  if (!phone) return { ok: false, error: 'phone_required' };
  if (isNaN(rawAdults) || rawAdults < 1) return { ok: false, error: 'adults_invalid' };

  // Ignore a repeated submission (for example a retry after a slow response).
  var cache = CacheService.getScriptCache();
  var sid = clean_(d.submissionId, 64);
  if (sid && cache.get('sid:' + sid)) return { ok: true };

  var days = Object.prototype.toString.call(d.days) === '[object Array]' ? d.days.slice(0, 3).join(', ') : '';
  var row = [
    new Date(), name, clean_(d.dharma, 120), email, phone, clean_(d.city, 120),
    Math.min(rawAdults, 30), toInt_(d.kids, 0, 30), clean_(d.kidAges, 120), clean_(d.span, 80), clean_(days, 40),
    clean_(d.travel, 120), clean_(d.sleep, 80), clean_(d.first, 80), clean_(d.diet, 400),
    clean_(d.health, 1000), clean_(d.message, 1500)
  ];

  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    getSheet_().appendRow(row);
    if (sid) cache.put('sid:' + sid, '1', 21600);
  } finally {
    lock.releaseLock();
  }

  if (NOTIFY_EMAIL) {
    try {
      var lines = [];
      for (var i = 1; i < HEADERS.length; i++) lines.push(HEADERS[i] + ': ' + row[i]);
      MailApp.sendEmail(NOTIFY_EMAIL, 'New retreat registration: ' + name, lines.join('\n'));
    } catch (err) {
      // A mail failure must not lose a registration that is already saved.
    }
  }
  return { ok: true };
}

function getSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
  if (sh.getLastRow() === 0) {
    sh.appendRow(HEADERS);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold');
  }
  return sh;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/** Trim, limit length, and neutralize spreadsheet formulas (cells starting with = + - @). */
function clean_(v, max) {
  var s = (v === null || v === undefined) ? '' : String(v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim();
  if (s.length > max) s = s.slice(0, max);
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s;
}

function toInt_(v, min, max) {
  var n = parseInt(v, 10);
  if (isNaN(n)) n = min;
  return Math.max(min, Math.min(max, n));
}
