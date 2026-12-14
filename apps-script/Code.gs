/**
 * Registration endpoint for the Spring 2027 retreat site.
 * The static site (GitHub Pages) POSTs JSON here; each registration becomes one row in the bound Google Sheet.
 */

// Optional: organizer email that receives a notification for each registration. Leave empty to disable.
var NOTIFY_EMAIL = '';

// Confirmation email sent to the person who registered.
var SEND_CONFIRMATION = true;
var CC_EMAIL = 'sakuralotus-bcs@googlegroups.com';   // Copied on every confirmation email. Leave empty to disable.
var MAX_CONFIRMATIONS_PER_DAY = 45;   // Gmail allows about 100 recipients/day via Apps Script; each confirmation has 2 recipients (to + CC), so keep headroom.
var REPLY_TO_EMAIL = 'sakuralotus-bcs@googlegroups.com';
var SENDER_NAME = 'Sakura Lotus';
// Subject (A1) and body (A2) are read from this sheet tab so organizers can edit the wording without touching code.
// Body placeholders: {{name}} and {{summary}}. The Vietnamese defaults live in Content.gs.
var TEMPLATE_SHEET = 'EmailTemplate';
var LEGACY_SUBJECT = 'Registration received: Spring 2027 retreat';
var FEES_YEN = { 1: 5000, 2: 15000, 3: 20000 };   // Fee per adult by number of days attended.

var SHEET_NAME = 'Registrations';
var HEADERS = [
  'Timestamp', 'Email', 'Full name', 'Birth year', 'Gender', 'Companions', 'Total people', 'Phone',
  'Needs support', 'Days', 'Fee per adult (yen)', 'Overnight', 'Travel', 'Pickup at station', 'Pickup days',
  'Food allergy', 'Allergy details', 'Photo consent', 'Volunteer', 'Volunteer groups', 'Acknowledged deadline'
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

/** Run once from the editor to grant permissions and create the header row and the email template tab. */
function setup() {
  getSheet_();
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var t = ss.getSheetByName(TEMPLATE_SHEET);
  if (!t) {
    t = ss.insertSheet(TEMPLATE_SHEET);
    t.setColumnWidth(1, 600);
    resetEmailTemplate();
  } else if (String(t.getRange('A1').getValue() || '').trim() === LEGACY_SUBJECT) {
    resetEmailTemplate(); // Replace the old English default with the Vietnamese default.
  }
  Logger.log('Ready. Spreadsheet: ' + ss.getUrl());
}

/** Overwrites the EmailTemplate tab with the default wording from Content.gs. */
function resetEmailTemplate() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var t = ss.getSheetByName(TEMPLATE_SHEET) || ss.insertSheet(TEMPLATE_SHEET);
  t.getRange('A1').setValue(EMAIL_CONTENT.SUBJECT);
  t.getRange('A2').setValue(EMAIL_CONTENT.BODY);
  t.getRange('A2').setWrap(true);
}

function handleRegistration_(d) {
  d = d || {};
  // Honeypot: real visitors never fill this hidden field. Pretend success so bots learn nothing.
  if (d.website) return { ok: true };

  var email = clean_(d.email, 160), name = clean_(d.name, 120), phone = clean_(d.phone, 60);
  var birthYear = parseInt(d.birthYear, 10), total = parseInt(d.total, 10);
  var gender = clean_(d.gender, 20), travel = clean_(d.travel, 120), pickup = clean_(d.pickup, 20);
  var allergy = clean_(d.allergy, 20), photo = clean_(d.photo, 200), volunteer = clean_(d.volunteer, 20);
  var days = list_(d.days, 3), nights = list_(d.nights, 3);

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: 'email_invalid' };
  if (!name) return { ok: false, error: 'name_required' };
  if (isNaN(birthYear) || birthYear < 1900 || birthYear > 2100) return { ok: false, error: 'birth_year_invalid' };
  if (!gender) return { ok: false, error: 'gender_required' };
  if (isNaN(total) || total < 1) return { ok: false, error: 'total_invalid' };
  if (!phone) return { ok: false, error: 'phone_required' };
  if (!days.length) return { ok: false, error: 'days_required' };
  if (!nights.length) return { ok: false, error: 'overnight_required' };
  if (!travel || !pickup || !allergy || !photo || !volunteer) return { ok: false, error: 'answer_required' };
  if (d.ack !== true) return { ok: false, error: 'ack_required' };

  // Ignore a repeated submission (for example a retry after a slow response).
  var cache = CacheService.getScriptCache();
  var sid = clean_(d.submissionId, 64);
  if (sid && cache.get('sid:' + sid)) return { ok: true };

  var fee = FEES_YEN[days.length] || '';
  var fields = {
    email: email, name: name, birthYear: birthYear, gender: gender,
    companions: clean_(d.companions, 1000), total: Math.min(total, 60), phone: phone,
    needSupport: d.needSupport === true ? EMAIL_CONTENT.YES : '',
    days: days.join(', '), fee: fee ? String(fee).replace(/\B(?=(\d{3})+(?!\d))/g, ',') + ' ' + EMAIL_CONTENT.YEN : '', nights: nights.join(', '),
    travel: travel, pickup: pickup, pickupDays: list_(d.pickupDays, 3).join(', '),
    allergy: allergy, allergyDetail: clean_(d.allergyDetail, 400), photo: photo,
    volunteer: volunteer, volGroups: list_(d.volGroups, 3).join(', '), ack: EMAIL_CONTENT.YES
  };
  // Column order must match HEADERS (after the timestamp).
  var order = ['email', 'name', 'birthYear', 'gender', 'companions', 'total', 'phone', 'needSupport', 'days', 'fee',
    'nights', 'travel', 'pickup', 'pickupDays', 'allergy', 'allergyDetail', 'photo', 'volunteer', 'volGroups', 'ack'];
  var row = [new Date()];
  for (var i = 0; i < order.length; i++) row.push(fields[order[i]]);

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
      for (var j = 1; j < HEADERS.length; j++) lines.push(HEADERS[j] + ': ' + row[j]);
      MailApp.sendEmail(NOTIFY_EMAIL, 'New retreat registration: ' + name, lines.join('\n'));
    } catch (err) {
      // A mail failure must not lose a registration that is already saved.
    }
  }
  var mailed = canMail ? sendConfirmation_(name, email, fields, order) : false;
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

/** Sends the registrant a copy of their registration, in Vietnamese. Returns true if the mail was handed to the mail service. */
function sendConfirmation_(name, email, fields, order) {
  try {
    var subject = EMAIL_CONTENT.SUBJECT, body = EMAIL_CONTENT.BODY;
    var t = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(TEMPLATE_SHEET);
    if (t) {
      var a1 = String(t.getRange('A1').getValue() || '').trim();
      var a2 = String(t.getRange('A2').getValue() || '').trim();
      if (a1 && a1 !== LEGACY_SUBJECT) { subject = a1; if (a2) body = a2; }
    }
    var lines = [EMAIL_CONTENT.TITLE, ''];
    for (var i = 0; i < order.length; i++) {
      var k = order[i], v = fields[k];
      if (v !== '' && v !== null && v !== undefined) lines.push(EMAIL_CONTENT.LABELS[k] + ': ' + v);
    }
    body = body.split('{{name}}').join(name).split('{{summary}}').join(lines.join('\n'));
    var msg = { to: email, subject: subject, body: body, replyTo: REPLY_TO_EMAIL, name: SENDER_NAME };
    if (CC_EMAIL) msg.cc = CC_EMAIL;
    MailApp.sendEmail(msg);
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

/** Returns up to max cleaned strings from an array, or an empty list. */
function list_(v, max) {
  if (Object.prototype.toString.call(v) !== '[object Array]') return [];
  var out = [];
  for (var i = 0; i < v.length && out.length < max; i++) {
    var s = clean_(v[i], 80);
    if (s) out.push(s);
  }
  return out;
}
