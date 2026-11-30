# Swami Om Trading Hub — Android app project

This Android Studio project packages the supplied website files inside a native Android WebView shell.

## Project settings
- App name: Swami Om Trading Hub
- Application ID: `com.swamiom.tradinghub`
- Version: 1.0.0 (versionCode 1)
- Minimum Android: 7.0 (API 24)
- Target Android: 16 (API 36), required for new Play Store submissions from 31 August 2026.
- Website data: `app/src/main/assets/www/`
- Existing Google Apps Script API configuration is retained in `assets/www/assets/js/config.js`.

## Build with Android Studio
1. Install the latest stable Android Studio.
2. Install Android SDK Platform 36 and the Android 16 build tools from SDK Manager.
3. Open this folder (`SwamiOmTradingHubAndroid`) in Android Studio.
4. Allow Gradle sync and dependency downloads.
5. Test on a physical Android phone and emulator. Check home, trade history, filters, screenshot upload in admin, links, and live Apps Script data.
6. For a Play Store release: **Build > Generate Signed Bundle / APK > Android App Bundle**.
7. Create a new upload key, keep its keystore and passwords private and backed up, and generate the signed `.aab`.
8. Upload the `.aab` in Google Play Console and complete the app-content, Data safety, privacy policy, target audience, ads, and financial-features declarations.

## Important configuration / release checks
- The website ZIP contains Firebase placeholder values (`YOUR_FIREBASE_API_KEY`, etc.). Push notifications are **not enabled** by this Android wrapper. Set up a Firebase Android app and implement native Firebase Cloud Messaging before advertising push notifications as a feature.
- The website's browser push notification code is not equivalent to native Android push notifications.
- The AdSense script is omitted from the Android app copy and web ad placeholders are hidden. Do not put AdSense web ads inside this WebView app. If you want in-app ads, integrate Google AdMob and complete its policy setup separately.
- The included web privacy policy is a starter policy. Update it to accurately describe actual data collection, Google Sheets/Drive, Firebase (if enabled), analytics and advertising before Play submission.
- The package ID `com.swamiom.tradinghub` is a suggested identifier. Changing it after publishing creates a different app.
- Google Play approval is not guaranteed. A thin website wrapper may be rejected if it provides insufficient app-specific value. Test the app and consider adding useful native functionality before submitting.
- Review all trading content, financial-services declarations, disclaimers and local legal requirements. Do not imply guaranteed returns.

## Security
- The app uses HTTPS-only network access, disables file URL access, and uses AndroidX WebViewAssetLoader for packaged website files.
- Do not expose the Apps Script admin key in the website or app. Keep privileged operations protected on the server.
- Anyone can inspect client-side code packaged in an app. Never store secrets in HTML, JavaScript, or app resources.
