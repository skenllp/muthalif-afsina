/**
 * Wishes Wall + RSVP backend — Google Apps Script (free).
 * Stores wishes ("Wishes" tab) and RSVPs ("RSVP" tab) in the Google Sheet this script is attached to.
 * Setup steps: see apps-script/README.md
 *
 * To hide a wish: set its "Approved" cell to FALSE (or delete the row).
 */

var SHEET_NAME = 'Wishes';
var RSVP_SHEET = 'RSVP';
var MAX_RETURN = 300;

function getRsvpSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(RSVP_SHEET);
  if (!sh) {
    sh = ss.insertSheet(RSVP_SHEET);
    sh.appendRow(['Timestamp', 'Name', 'Phone', 'Attending', 'Guests', 'Message']);
    sh.setFrozenRows(1);
  }
  return sh;
}

function getSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(SHEET_NAME);
    sh.appendRow(['Timestamp', 'Name', 'Message', 'Approved']);
    sh.setFrozenRows(1);
  }
  return sh;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

// Prevent spreadsheet formula injection and trim length
function clean_(value, max) {
  var s = String(value == null ? '' : value).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim();
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s.slice(0, max);
}

// GET -> list of approved wishes, newest first
function doGet() {
  var sh = getSheet_();
  var values = sh.getDataRange().getValues().slice(1);
  var wishes = [];
  for (var i = values.length - 1; i >= 0 && wishes.length < MAX_RETURN; i--) {
    var r = values[i];
    if (r[3] === false || String(r[3]).toUpperCase() === 'FALSE') continue;
    if (!r[1] || !r[2]) continue;
    wishes.push({
      time: r[0] instanceof Date ? r[0].toISOString() : String(r[0]),
      name: String(r[1]).replace(/^'/, ''),
      message: String(r[2]).replace(/^'/, '')
    });
  }
  return json_({ ok: true, wishes: wishes });
}

// POST -> add a wish
function doPost(e) {
  try {
    var data = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (data.website) return json_({ ok: true }); // honeypot

    // ----- RSVP -----
    if (data.type === 'rsvp') {
      var rName = clean_(data.name, 60);
      var phone = String(data.phone || '').replace(/[^\d+ ]/g, '').trim().slice(0, 15);
      if (rName.length < 2 || phone.replace(/\D/g, '').length < 10) {
        return json_({ ok: false, error: 'Name and phone are required.' });
      }
      var attend = data.attend === 'No' ? 'No' : 'Yes';
      var rLock = LockService.getScriptLock();
      rLock.waitLock(10000);
      try {
        getRsvpSheet_().appendRow([
          new Date(), rName, "'" + phone, attend,
          attend === 'No' ? 0 : clean_(data.guests, 4), clean_(data.message, 300)
        ]);
      } finally {
        rLock.releaseLock();
      }
      return json_({ ok: true });
    }

    // ----- WISH -----
    var name = clean_(data.name, 60);
    var message = clean_(data.message, 500);
    if (name.length < 2 || message.length < 2) {
      return json_({ ok: false, error: 'Name and message are required.' });
    }

    // Light rate limit: 1 wish per name+message per 10 minutes
    var cache = CacheService.getScriptCache();
    var key = Utilities.base64Encode(Utilities.computeDigest(
      Utilities.DigestAlgorithm.MD5, name + '|' + message));
    if (cache.get(key)) return json_({ ok: true, duplicate: true });
    cache.put(key, '1', 600);

    var lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      getSheet_().appendRow([new Date(), name, message, true]);
    } finally {
      lock.releaseLock();
    }
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  }
}
