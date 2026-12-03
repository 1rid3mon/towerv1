# Lost Signal Android preview

Guest-only internal Android test package. Not a Play Store release.

- Android Studio/Android SDK 36, JDK 21 and Node 22. From this directory: `npm ci`, `npm run sync:android`, then `cd android && ./gradlew assembleDebug`.
- The app loads packaged game files on a local app origin. Tailwind and Font Awesome are packaged locally; unavailable Firebase account and leaderboard flows are not enabled for this preview. Save data in a browser is not modified or copied, and the guest preview saves in its own app. Do not uninstall a browser or overwrite local data to migrate.
- The preview application ID is separate from any future release. A production AAB will need its own signing, store account, privacy information, and verified account/cloud save support. Never use the debug key for a store release.
