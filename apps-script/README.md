# Wishes Wall + RSVP — Backend Setup (5 minutes, free)

Wishes and RSVPs are saved in one Google Sheet. Wishes are shown to **everyone** visiting the site; RSVPs are private (only you see them in the sheet).

1. Go to https://sheets.new and create a sheet (name it e.g. "Wedding Wishes").
2. In the sheet: **Extensions → Apps Script**.
3. Delete the sample code and paste everything from [`Code.gs`](./Code.gs). Click **Save**.
4. Click **Deploy → New deployment**.
   - Type (gear icon): **Web app**
   - Execute as: **Me**
   - Who has access: **Anyone**
   - Click **Deploy**, then **Authorize access** and allow the permissions.
5. Copy the **Web app URL** (ends with `/exec`).
6. Open `js/config.js` and paste it:
   ```js
   "wishes": {
     "apiUrl": "https://script.google.com/macros/s/XXXXXXXX/exec"
   },
   ```
7. Redeploy the site to Vercel.

## Managing wishes & RSVPs
- All wishes appear in the **Wishes** tab of the sheet.
- To hide a wish, change its **Approved** cell to `FALSE` (or delete the row).
- RSVPs appear in the **RSVP** tab (Name, Phone, Attending, Guests, Message). Use `=SUM(E:E)` to count total guests.

## Updating the script later
If you edit `Code.gs`, use **Deploy → Manage deployments → Edit (pencil) → Version: New version → Deploy** so the same URL keeps working.
