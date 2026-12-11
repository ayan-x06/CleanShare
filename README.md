# CleanShare

**Privacy-first cleanup for AI chat transcripts, running in your browser.**

Language: English · [简体中文](README.zh-CN.md) · [اردو](README.ur.md) · [Русский](README.ru.md)

CleanShare helps you review likely sensitive details, choose what to redact, preview a cleaned copy, and download it. The original file is read only.

## Features

- Import `.txt` and `.md` files by picker or drag-and-drop (maximum 2 MiB).
- Find common API keys and tokens, email addresses, phone numbers, and Windows or Unix-style local paths.
- Review each match and choose to redact it or keep it.
- Add a custom phrase for names, projects, or other conversation-specific details.
- Reuse consistent placeholders such as `[EMAIL_1]` for repeated values.
- Preview the cleaned text before downloading a separate `.clean.txt` or `.clean.md` copy.
- Start over to clear the transcript and review state.

## Try it

Open a terminal in this folder and run:

```powershell
npm install
npm run dev
```

Open the local URL printed by Vite. Build the app and run its focused tests with:

```powershell
npm run build
npm test
```

After a successful build, open `CleanShare.html` directly for the self-contained app. The build also writes a standalone `dist/index.html`. The top-level `index.html` is the Vite development entry; use `npm run dev` to view it.

The supplied `cleanshare-test-sample.txt` contains fictional examples. Add `Project Juniper` as a custom phrase to try custom redaction.

## Architecture

- `src/lib/importers.ts` validates size and supported formats; new plain-text formats can be added at this boundary.
- `src/lib/detection.ts` finds candidate values and resolves overlapping matches.
- `src/lib/redaction.ts` replaces only selected detections and keeps labels consistent for repeated values.
- `src/lib/download.ts` creates a separate download and revokes its temporary object URL.
- `src/App.tsx` manages the review flow and renders imported text as text, not HTML.
- `scripts/make-standalone.mjs` inlines the production JavaScript and CSS into the standalone HTML.

## Privacy

File reading, detection, redaction, and preview happen in the browser. CleanShare has no backend, account, AI call, analytics, telemetry, cloud sync, or persistent transcript storage. Transcript content stays in page memory until you clear it or close the page. It is not written to logs or summaries.

The profile image is bundled locally. CleanShare makes no background network requests; the GitHub profile card navigates to GitHub only when clicked.

## Detection limits

Pattern detection is a helpful first pass, not a guarantee. It can miss unusual credentials, names, addresses, or other context-specific details, and it can flag harmless text. Review each match and the cleaned preview before sharing. CleanShare does not claim a transcript is guaranteed safe.

## Supported files

Only `.txt` and `.md` files up to 2 MiB are supported. Provider-specific ChatGPT or Claude imports and other file formats are not included.

## Development

Runtime dependencies are React and React DOM. Vite, TypeScript, and Vitest are used for development, builds, and tests. No remote fonts, scripts, images, or styles are loaded.

See [SECURITY.md](SECURITY.md) for vulnerability reporting and [LICENSE](LICENSE) for the MIT license.

© 2026 ayan-x06