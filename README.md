# Lingo

A small web app for practising **speaking, listening and comprehension** in Korean and Russian at A1 level. It runs entirely in the browser using the Web Speech API: no server, no accounts, progress saved in `localStorage`.

## What's in it

| Tab | What you do |
| --- | --- |
| **Speak** | See a phrase set in manuscript-paper cells, hear it (normal or slow), then say it. The recogniser scores you 0–100 and marks which characters it heard. Your own recording plays back next to the model. |
| **Listen** | Hear a phrase without reading it, then pick its meaning or pick which written phrase you heard. |
| **Understand** | Short conversations (café, meeting someone, directions) played with two voices. Listen first, reveal the transcript or English only if needed, then answer questions. |
| **Hangul / Cyrillic** | Letter chart you can tap to hear, plus a sound quiz. |
| **Progress** | Phrases said clearly, listening accuracy, conversations understood, practice streak. |

## Browser notes

- **Speech scoring** needs Chrome or Edge (desktop or Android). Other browsers still let you record yourself and compare with the model.
- **Audio** uses the voices installed on your device. If there's no Korean or Russian voice, the app tells you how to add one (Windows: Settings › Time & language › Language & region › add the language with speech).
- The microphone needs HTTPS or `localhost`.

## Run locally

```bash
npm install
npm run dev
```

## Deploy

Every push to `main` builds and deploys to GitHub Pages via `.github/workflows/deploy.yml`. If the first run fails at "configure-pages", open **Settings › Pages** in the repo, set **Source** to **GitHub Actions**, and re-run the workflow.

## Adding content

All lessons live in `src/data/korean.ts` and `src/data/russian.ts`: phrases, letters and dialogues with questions. To add a language, copy one of those files, fill it in, add its code to `LangCode` in `src/data/types.ts`, register it in `src/data/index.ts`, and add an empty entry for it in `src/lib/progress.ts`.
