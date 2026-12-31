# Lingo

A small web app for practising **speaking, listening and comprehension** at A1 level (Russian also at A2) in Arabic, Bengali, French, German, Greek, Hindi, Hungarian, Korean, Russian, Spanish, Tagalog, Thai, Tibetan and Turkish, plus a short course on Latin word roots. It runs entirely in the browser using the Web Speech API: no server, no accounts, progress saved in `localStorage`.

## What's in it

| Tab | What you do |
| --- | --- |
| **Review** | Spaced repetition. Phrases that are due, overdue or still weak come back English-first; say them from memory. A clear pass (85%+) moves a phrase further out (1, 3, 7, 14, 30 days); a miss brings it back today. Missed Listen answers and failed Speak attempts also put a phrase back in the queue. |
| **Speak** | See a phrase set in manuscript-paper cells, hear it (normal or slow), then say it. The recogniser scores you 0–100 and marks which characters it heard. Your own recording plays back next to the model. |
| **Listen** | Hear a phrase without reading it, then pick its meaning or pick which written phrase you heard. |
| **Understand** | Short conversations (café, meeting someone, directions) played with two voices. Listen first, reveal the transcript or English only if needed, then answer questions. |
| **Hangul / Cyrillic / …** | Letter chart you can tap to hear, plus a sound quiz. Named after the course's script. In Latin it is **Roots**: word roots, the English words built on them, and a meaning quiz. |
| **Write** | Only on touch screens (phones, tablets, the Android app, touch or pen PCs). Draw letters and short words with a finger or stylus, tracing a grey guide or from memory, one square per character. Each square is scored on how much of the letter you covered and how much ink stayed on it, with missed parts shown in red. Stroke order is not checked yet. |
| **Test** | Topic checks (a quick quiz per topic) and timed practice tests: Russian follows TORFL A1 and A2, Korean follows the paper TOPIK I, and Turkish covers the four TYS skills at A1. The other languages have topic checks only. Each part can be retaken on its own, and "Study next" lists what you missed. Writing and speaking are marked by you against a sample. The questions are original, not past papers. |
| **Progress** | Phrases said clearly, listening accuracy, conversations understood, practice streak. |

## Offline use

The website opens without a connection after one visit: a service worker saves the app and the fonts its lessons use (about 6 MB) in the background. After an update, the new version is downloaded on the next visit and shows on the one after. The Android app has everything inside it from the start.

Fonts come from the `@fontsource` packages listed in `src/fonts.ts`, not from Google Fonts. Playing phrases and scoring speech depend on the device: they work offline only with voices and speech recognition that run on it, such as Android's downloaded language packs. Many browsers send speech to an online service.

## Browser notes

- **Speech scoring** needs Chrome or Edge (desktop or Android). Other browsers still let you record yourself and compare with the model.
- **Audio** uses the voices installed on your device. If there's no voice for the course you open, the app tells you how to add one (Windows: Settings › Time & language › Language & region › add the language with speech).
- **Tibetan has no audio.** Phones and browsers can't speak or recognise it, so that course is reading, pronunciation guides, your own recordings and marking yourself.
- **Latin** uses a Latin voice, or an Italian one if there is none. Browsers may not be able to score it.
- The microphone needs HTTPS or `localhost`.

## Run locally

```bash
npm install
npm run dev
```

## Deploy

Every push to `main` builds and deploys to GitHub Pages via `.github/workflows/deploy.yml`. If the first run fails at "configure-pages", open **Settings › Pages** in the repo, set **Source** to **GitHub Actions**, and re-run the workflow.

## Android app

The same app is wrapped with [Capacitor](https://capacitorjs.com) as an Android APK. On Android it uses the phone's own speech engines (native plugins) because Android's WebView has no Web Speech API.

- **Get the APK:** download the latest APK from **Releases** on your phone, open it, and allow installs from that source. Releases are made by pushing a version tag (see below).
- **Updates** install over the previous release and keep your progress, as long as every release is signed with the same release key.
- **Build check:** every pull request and push to `main` runs `.github/workflows/android.yml`, which runs the tests and builds the APK without publishing it. The debug APK from that run is under the run's **Artifacts** for 14 days if you want to try a change before releasing it.
- **Speech:** recognition uses Google's speech service, so the phone needs the Google app / Speech Services by Google. If a language has no voice, open **Voice › Install voices** in the app.
- On Android the app doesn't record your voice for playback, because the recogniser needs the microphone to itself.

Build locally (needs Android Studio / the Android SDK and JDK 21):

```bash
npm install
npm run build
npx cap sync android
cd android && ./gradlew assembleDebug
# APK: android/app/build/outputs/apk/debug/app-debug.apk
```

Local debug builds are signed with a fixed, non-secret debug key (`android/app/lingo-debug.keystore`), so they install over each other but not over release builds.

## Releasing the Android app

Push a tag like `v1.2.3` and `.github/workflows/release.yml` builds a release-signed APK, publishes it as a GitHub Release named `Lingo for Android 1.2.3`, and deletes all but the newest 5 releases (and their tags).

```bash
git checkout main && git pull
git tag v1.0.0
git push origin v1.0.0
```

The Android version code comes from the tag (`v1.2.3` becomes `10203`), so each new tag must be higher than the last, and the minor and patch numbers must stay between 0 and 99.

### One-time setup: the signing key

Release APKs are signed with your own private key, kept in repo secrets. Make it once and keep a backup: if it's lost, future releases can't install over the old ones.

1. Make the key (`keytool` comes with Java or Android Studio). Pick your own passwords:

   ```bash
   keytool -genkeypair -v -keystore lingo-release.jks -alias lingo \
     -keyalg RSA -keysize 2048 -validity 10000
   ```

2. Turn it into text for GitHub:

   ```bash
   base64 -w0 lingo-release.jks > lingo-release.jks.txt   # macOS: base64 -i lingo-release.jks -o lingo-release.jks.txt
   ```

   On Windows PowerShell: `[Convert]::ToBase64String([IO.File]::ReadAllBytes("lingo-release.jks")) > lingo-release.jks.txt`

3. In the repo, open **Settings › Secrets and variables › Actions › New repository secret** and add:

   | Secret | Value |
   | --- | --- |
   | `ANDROID_KEYSTORE_BASE64` | contents of `lingo-release.jks.txt` |
   | `ANDROID_KEYSTORE_PASSWORD` | the keystore password |
   | `ANDROID_KEY_ALIAS` | `lingo` |
   | `ANDROID_KEY_PASSWORD` | the key password (same as the keystore password unless you set a different one) |

4. Keep `lingo-release.jks` and the passwords somewhere safe, and never commit them.

The first release-signed APK can't install over the older debug-signed builds (`apk-N` releases), because Android only accepts updates signed with the same key. Uninstall the old app first; note that this clears its saved progress.

## Adding content

Practice tests live in `src/data/tests/`, one file per language. In each question the correct answer comes first; options are shuffled when a test starts. A language can do without one; its Test tab then has topic checks only.

Phrases and conversations are A1 unless they have `level: "A2"`. A course with both gets a level switch; see `src/data/russian-a2.ts` and `src/data/tests/russian-a2.ts`. Topic names must differ between levels, because check results are saved by topic.

Each language is one file in `src/data/`: phrases, letters and dialogues with questions. To add a language, copy one of those files, fill it in, add its code to `LangCode` in `src/data/types.ts` and register it in `src/data/index.ts`. If its script needs another font, add the font in `src/fonts.ts`, `vite.config.ts` (licence), `src/styles.css` and `guideFont` in `src/components/Write.tsx`. `npm test` checks every course for missing or repeated entries.
