# Imam Ali Center for iPhone

This SwiftUI app adapts the [Imam Ali Center website](https://imamalicenter.org/) for iPhone. It targets iOS 17 and later. Use Xcode with an installed iOS Simulator runtime.

## Windows preview

Double-click **Preview-Windows.cmd** with Node.js installed, or run `node Tools/preview.cjs` from this directory. Open [the local preview](http://127.0.0.1:3104/) and choose iPhone, iPad or Full size. This interactive browser preview approximates the SwiftUI tab screens and uses the same packaged detail pages as iOS. Windows forms open in Preview mode. Choose Live form to submit reviewed details after verification. The gift preview is simulated and never accepts payments. The server listens on loopback and relays live form requests to the Center over HTTPS.

## Preview on a separate iPhone

Double-click **Preview.command** in Finder. The launcher builds and runs the app on **IAC • App Preview**. To see its screen, open Simulator and choose **File → Open Simulator → [iOS version] → IAC • App Preview**. The launcher prints the version and device ID in Terminal.

The launcher reuses the project’s verified device ID or creates a dedicated iPhone. Its device receipt and Xcode build files live in `.iac-preview` beside the project. It leaves the simulator running for you to explore.

## Open in Xcode

Open **ImamAliCenter.xcodeproj**, choose the **ImamAliCenter** scheme, select **IAC • App Preview** as the destination, and press **⌘R**. The launcher creates this destination on first use if needed. For a physical iPhone, choose your development team in the app target’s **Signing & Capabilities** settings.

## Content and connectivity

The app keeps the native SwiftUI home screen, programs, directory, visit screen and prayer schedule. The iOS app refreshes weekly gatherings from the Center and keeps the most recent valid schedule for offline use. Prayer times use fixed Springfield coordinates on the device. The preview uses the packaged weekly schedule and matches the Springfield calculations. The calculated Hijri calendar follows the Center’s selected Umm al-Qura calendar. Local announcements determine observances.

The reader loads only the packaged entry point, scripts, styles, photos and imported articles. Navigation stays inside the reader. The iOS reader offers copy-only external references and video links and rejects subframe navigation. The Windows preview can play a video after an explicit tap. Giving is inquiry-only on iOS. No card payments, checkout links, uploads or identity documents are accepted. The native visit screen uses Apple Maps.

On iOS the local forms can request a verification challenge and send user-reviewed, consented data directly to IAC. Only the verification, public inquiry and service request routes are available through the native bridge. Redirects are rejected. The Windows preview uses a separate local relay. The preview has no live payment endpoint.

## Refreshing the library

Run these commands from the project root with Node.js 24. The checked-in content requires no npm installation for viewing.

```sh
npm ci --prefix Tools --ignore-scripts
node Tools/snapshot.cjs
node Tools/compile.cjs
```

Continue to the next command only after the previous one succeeds. The importer reads the published navigation, additional home sections, video identifiers and service questionnaire. It discards remote scripts, navigation, embeds and hidden checkout panels. Add any missing photos to App/Resources/Content/assets before rebuilding. Review changes to contact details, photos, fees, service fields, the fallback weekly schedule and policies against the live site. The fallback schedule, cover rotation and hall estimate are maintained separately.

## Testing delivery and preparing a release

Run `npm test --prefix Tools` and `python3 Tools/review_check.py` before building. With Node 24 and a local IAC Cloudflare project, set `IAC_WORKER` to the absolute path of its `src/index.mjs` before running the tests. The optional integration test exercises the server's inbox path using an isolated in-memory database, synthetic answers and disabled network delivery. Email delivery needs a staging service or an authorized recipient.

Run the review check on the .app and exported IPA too. Test copy controls, calendar, inquiries and accessibility on iPhone and iPad. Verify the live App Privacy label in App Store Connect separately. A passing manifest check cannot verify or change that label. The [app policy](https://jaafarsoccer12.github.io/imam-ali-center-ios/privacy.html) covers the app's own forms and is separate from website terms. Review the consent flow, data practices and opt-in email use whenever the app or its services change.
