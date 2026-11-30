# Swami Om Trading Hub Analysis

A responsive static website + Google Apps Script backend starter. Includes trade cards, filters, screenshot modal/slider, admin publishing UI, Google Sheets records, Google Drive image uploads, legal information pages and AdSense integration placeholders.

## Important before launch
- This package is a deployable starter, not yet connected to your Google account.
- Demo mode is ON. The homepage shows sample trades until you configure Apps Script.
- Replace the AdSense publisher placeholder with the exact code/client ID from your AdSense account.
- AdSense approval is decided by Google. The site must be live, useful, navigable and policy-compliant before requesting review.
- Replace the contact email and review the Privacy Policy for the exact services and data practices you use.
- Trade examples in demo mode are fictional sample data. Remove them before public launch.

## 1. Create Google Sheet
1. Create a new Google Sheet named `Swami Om Trades`.
2. Copy the spreadsheet ID from its URL (between `/d/` and `/edit`).

## 2. Create Google Drive folder
1. Create a Drive folder named `Swami Om Trade Screenshots`.
2. Copy its folder ID from the URL.

## 3. Configure Apps Script
1. Open `script.google.com` and create a new project.
2. Paste `google-apps-script/Code.gs` into `Code.gs`.
3. In Project Settings > Script Properties, add:
   - `SPREADSHEET_ID` = your Google Sheet ID
   - `DRIVE_FOLDER_ID` = your Drive folder ID
   - `ADMIN_KEY` = a long unique random password (at least 32 characters)
4. Set the project time zone to `Asia/Kolkata`.
5. Run `setup()` once and authorize the requested Google Sheets/Drive permissions.
6. Deploy > New deployment > type Web app:
   - Execute as: Me
   - Who has access: Anyone
7. Deploy and copy the Web App URL ending in `/exec`.

### Security notes
- Keep `ADMIN_KEY` only in Apps Script Script Properties. Never put it in `config.js`, HTML or GitHub.
- Admin login verifies the key on the server. The key is sent over HTTPS to Apps Script when an admin action is made. Use a long unique key and keep the admin page private.
- Uploaded chart images are set to “Anyone with the link can view” so public visitors can see them. Do not upload private documents or personal information.
- For a production deployment with stronger identity controls, move admin access behind Google sign-in / an authenticated backend rather than relying on a shared secret.

## 4. Connect frontend to Apps Script
Open `assets/js/config.js`:
- Set `API_URL` to the `/exec` URL you copied.
- Set `DEMO_MODE` to `false`.
- Save the file.

The public homepage calls `?action=listPublished`. The admin page uses POST actions for login, list, save and delete.

## 5. Local test
Open `index.html` in a browser. In demo mode you should see sample trade cards and the screenshot viewer. For backend testing, serve the folder from a local static server (or deploy it), because browser cross-origin restrictions can affect local `file://` pages.

## 6. Deploy to Cloudflare Pages
1. Create a GitHub repository and upload the contents of this folder.
2. In Cloudflare Dashboard > Workers & Pages > Create > Pages > Connect to Git.
3. Choose the repository.
4. Framework preset: None. Build command: leave blank (or `exit 0`). Build output directory: `/` or the repository root as prompted.
5. Deploy. Cloudflare Pages provides a `pages.dev` URL. Add a custom domain later if you own one.

## 7. Configure Google AdSense
1. Replace the sample `ca-pub-REPLACE_WITH_YOUR_PUBLISHER_ID` in `index.html` with your actual publisher ID and use the exact code shown in your AdSense account.
2. Add your live site/domain in AdSense > Sites and complete the verification steps.
3. Keep the site public and accessible to reviewers. Publish original educational content, complete navigation, About, Contact, Privacy Policy and Disclaimer pages.
4. Request review from AdSense when the site is ready. Ads do not display until Google approves the site.
5. Add the `ads.txt` file supplied by AdSense to the website root when your account instructs you to do so. Do not guess the publisher record.

### Ad placement
The starter reserves labeled ad areas. For manual ads, insert the exact ad unit code generated in your AdSense account into the relevant `.ad-slot` section only after approval. Alternatively, configure Auto ads in AdSense. Never click your own ads or ask visitors to click ads.

## Included pages
- `index.html` — public homepage and trade timeline viewer
- `history.html` — archive and filters
- `learning.html` — educational content starter
- `about.html`, `contact.html`, `privacy.html`, `disclaimer.html`
- `admin.html` — private trade publishing UI
- `google-apps-script/Code.gs` — Sheets/Drive API backend

## Current starter limitations to address before public production
- Admin key login is a simple shared-secret approach. Use an authenticated identity provider for higher assurance.
- Editing a trade updates its fields and appends newly selected screenshots; it does not currently remove old screenshots.
- Trade delete removes the Sheet record, not the Drive files; manually clean up orphaned images if needed.
- Contact page needs your official email.
- AdSense requires your exact publisher ID and Google review.

## Learning PDF Library (added)
- Admin login: open `admin.html`, sign in with the existing `ADMIN_KEY`.
- Use **Manage Learning PDFs** to add a title, category, description and one PDF (maximum 8 MB).
- PDFs are stored in Google Drive and their public metadata is stored in the `Learning` tab of the configured Google Sheet.
- The public `learning.html` page lists published PDFs with Preview and Download links and search.
- The backend uses `LEARNING_FOLDER_ID` if configured; otherwise it reuses `DRIVE_FOLDER_ID`.
- After replacing `Code.gs` in Apps Script, run `setup()` once if you want the `Learning` sheet created immediately, then deploy a **New version** of the Web App. Existing `SPREADSHEET_ID`, `DRIVE_FOLDER_ID`, and `ADMIN_KEY` properties remain in use.
- Upload this updated website folder to Cloudflare Pages as a new deployment. Keep `ads.txt` at the site root.
- Anyone with the PDF link can view the learning PDFs. Upload only material you own or are permitted to distribute.


## Notifications (in-app + browser push)

### What is included
- Public notification bell on Home, Trade History and Learning pages.
- In-app notification feed stored in the `Notifications` sheet.
- Browser push opt-in button; visitors must explicitly allow notifications.
- FCM tokens stored in the `PushSubscriptions` sheet.
- Publishing a new trade (or changing a draft to published) creates a notification.
- Uploading a Learning PDF creates a notification.
- Saving a trade as draft does not notify visitors.

### A. Update Apps Script
1. Open your existing Apps Script project.
2. Replace `Code.gs` with `google-apps-script/Code.gs` from this ZIP.
3. Add `google-apps-script/appsscript.json` as the project manifest (enable **Show "appsscript.json" manifest file** in Project Settings).
4. Keep your existing Script Properties: `SPREADSHEET_ID`, `DRIVE_FOLDER_ID`, `ADMIN_KEY`. Keep `LEARNING_FOLDER_ID` if you already use it. For push, also add `FIREBASE_PROJECT_ID` = your Firebase Project ID.
5. Run `setup()` once. It creates `Notifications` and `PushSubscriptions` tabs without deleting existing data.
6. Deploy > Manage deployments > Edit > New version > Deploy. Keep Execute as Me / Anyone.
7. Authorize the additional Firebase Messaging and external request scopes when prompted.

In-app notifications work after this step; browser push requires Firebase setup below.

### B. Configure Firebase for browser push
1. Open https://console.firebase.google.com/ and create or select a Firebase project.
2. Add a Web App in Project Overview > Add app > Web.
3. Copy its Firebase web config into `assets/js/config.js` under `FIREBASE`.
4. In Firebase Console > Project settings > Cloud Messaging, generate a Web Push certificate key pair. Copy the **Key pair** public key into `vapidKey` in `config.js`.
5. Copy the same Firebase config values into `firebase-messaging-sw.js` (do not add `vapidKey` in the service worker).
6. In Google Cloud Console for the Firebase project, enable **Firebase Cloud Messaging API (V1)**.
7. Ensure the Google account that owns/runs the Apps Script deployment has permission to send FCM messages in that Firebase project (Firebase Cloud Messaging API Admin role or equivalent).
8. Link the Apps Script project to a standard Google Cloud project that is the same Firebase project (Apps Script Project Settings > Google Cloud Platform project).
9. In Apps Script Project Settings, show the manifest file and confirm the Firebase Messaging and `script.external_request` OAuth scopes are present. Run `setup()`/a test function again and accept consent.
10. Deploy a new Apps Script version after any backend changes.

### C. Publish website
1. Upload the contents of the `learnproj` folder to your existing Cloudflare Pages project.
2. Confirm `https://swamiomtradinghub.com/firebase-messaging-sw.js` opens directly.
3. Confirm the site uses HTTPS (required for browser push).
4. Open the website, click the bell, then click **Enable browser notifications** and choose Allow.
5. Test by publishing a new trade or uploading a new learning PDF from the Admin Panel.

### Important notes
- In-app notifications are available to all website visitors; push notifications are sent only to visitors who explicitly subscribe and allow browser notifications.
- Push notifications require a supported browser and permission. Users can revoke permission at any time.
- This starter sends one FCM message per active token. For large audiences, move delivery to a queue/Cloud Functions rather than sending many requests in one Apps Script execution.
- The Firebase web config and VAPID public key are intended for the website. Never put service-account private keys, `ADMIN_KEY`, or other secrets in frontend files.
- The in-app feed currently shows the latest 50 notifications. Opening the bell marks the displayed notifications as read in that browser.
