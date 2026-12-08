# Lingo

A small web app for practising **speaking, listening and comprehension** in Korean, Russian and Turkish at A1 level. It runs entirely in the browser using the Web Speech API: no server, no accounts, progress saved in `localStorage`.

## What's in it

| Tab | What you do |
| --- | --- |
| **Review** | Spaced repetition. Phrases that are due, overdue or still weak come back English-first; say them from memory. A clear pass (85%+) moves a phrase further out (1, 3, 7, 14, 30 days); a miss brings it back today. Missed Listen answers and failed Speak attempts also put a phrase back in the queue. |
| **Speak** | See a phrase set in manuscript-paper cells, hear it (normal or slow), then say it. The recogniser scores you 0–100 and marks which characters it heard. Your own recording plays back next to the model. |
| **Listen** | Hear a phrase without reading it, then pick its meaning or pick which written phrase you heard. |
| **Understand** | Short conversations (café, meeting someone, directions) played with two voices. Listen first, reveal the transcript or English only if needed, then answer questions. |
| **Hangul / Cyrillic** | Letter chart you can tap to hear, plus a sound quiz. |
| **Write** | Only on touch screens (phones, tablets, the Android app, touch or pen PCs). Draw letters and short words with a finger or stylus, tracing a grey guide or from memory, one square per character. Each square is scored on how much of the letter you covered and how much ink stayed on it, with missed parts shown in red. Stroke order is not checked yet. |
| **Progress** | Phrases said clearly, listening accuracy, conversations understood, practice streak. |

## Browser notes

- **Speech scoring** needs Chrome or Edge (desktop or Android). Other browsers still let you record yourself and compare with the model.
- **Audio** uses the voices installed on your device. If there's no Korean, Russian or Turkish voice, the app tells you how to add one (Windows: Settings › Time & language › Language & region › add the language with speech).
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

- **Get the APK:** every push to `main` runs `.github/workflows/android.yml`, which builds the APK and attaches it to a new release under **Releases**. Download it on your phone, open it, and allow installs from that source.
- **Updates** install over the previous version and keep your progress: builds are signed with a fixed debug key (`android/app/lingo-debug.keystore`, not secret) and the version code is the CI run number.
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

## Adding content

All lessons live in `src/data/korean.ts`, `src/data/russian.ts` and `src/data/turkish.ts`: phrases, letters and dialogues with questions. To add a language, copy one of those files, fill it in, add its code to `LangCode` in `src/data/types.ts`, register it in `src/data/index.ts`, and add an empty entry for it in `src/lib/progress.ts`.
