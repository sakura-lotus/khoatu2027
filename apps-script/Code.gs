/**
 * Registration endpoint for the Spring 2027 retreat site.
 * The static site (GitHub Pages) POSTs JSON here; each registration becomes one row in the bound Google Sheet.
 */

// Optional: organizer email that receives a notification for each registration. Leave empty to disable.
var NOTIFY_EMAIL = '';

// Confirmation email sent to the person who registered.
var SEND_CONFIRMATION = true;
var MAX_CONFIRMATIONS_PER_DAY = 80;   // Gmail allows about 100 mails/day via Apps Script; keep headroom.
var REPLY_TO_EMAIL = 'sakuralotus-bcs@googlegroups.com';
var SENDER_NAME = 'Sakura Lotus';
// Subject (A1) and body (A2) are read from this sheet tab so organizers can edit the wording without touching code.
// Body placeholders: {{name}} and {{summary}}.
var TEMPLATE_SHEET = 'EmailTemplate';
var DEFAULT_SUBJECT = 'Registration received: Spring 2027 retreat';
var DEFAULT_BODY = 'Dear {{name}},\n\nWe have received your registration. A copy of what you sent is below.\n\n{{summary}}\n\nSakura Lotus sangha';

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
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss.getSheetByName(TEMPLATE_SHEET)) {
    var t = ss.insertSheet(TEMPLATE_SHEET);
    t.getRange('A1').setValue(DEFAULT_SUBJECT);
    t.getRange('A2').setValue(DEFAULT_BODY);
    t.setColumnWidth(1, 600);
  }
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

  var canMail = false;
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    getSheet_().appendRow(row);
    if (sid) cache.put('sid:' + sid, '1', 21600);
    canMail = SEND_CONFIRMATION && takeMailQuota_();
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
  var mailed = canMail ? sendConfirmation_(name, email, row) : false;
  return { ok: true, mailed: mailed };
}

/** Counts confirmation mails per day (Asia/Tokyo) so the public endpoint cannot be used to send unlimited mail. */
function takeMailQuota_() {
  var props = PropertiesService.getScriptProperties();
  var key = 'mail:' + Utilities.formatDate(new Date(), 'Asia/Tokyo', 'yyyyMMdd');
  var n = parseInt(props.getProperty(key), 10) || 0;
  if (n >= MAX_CONFIRMATIONS_PER_DAY) return false;
  props.setProperty(key, String(n + 1));
  return true;
}

/** Sends the registrant a copy of their registration. Returns true if the mail was handed to the mail service. */
function sendConfirmation_(name, email, row) {
  try {
    var subject = DEFAULT_SUBJECT, body = DEFAULT_BODY;
    var t = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(TEMPLATE_SHEET);
    if (t) {
      var a1 = String(t.getRange('A1').getValue() || '').trim();
      var a2 = String(t.getRange('A2').getValue() || '').trim();
      if (a1) subject = a1;
      if (a2) body = a2;
    }
    var lines = [];
    for (var i = 1; i < HEADERS.length; i++) {
      if (row[i] !== '' && row[i] !== null && row[i] !== undefined) lines.push(HEADERS[i] + ': ' + row[i]);
    }
    body = body.split('{{name}}').join(name).split('{{summary}}').join(lines.join('\n'));
    MailApp.sendEmail({ to: email, subject: subject, body: body, replyTo: REPLY_TO_EMAIL, name: SENDER_NAME });
    return true;
  } catch (err) {
    return false; // The registration is already saved; a mail failure must not turn into an error for the visitor.
  }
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
