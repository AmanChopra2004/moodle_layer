# Moodle Layer

Collaborative reading environment for cohorts studying long-form PDFs. Students highlight pages, attach multimodal explanations, react with "This helped me" signals, and continue the discussion through threaded replies—all while the platform translates and narrates content in each learner's preferred language.

## Feature Highlights
- **PDF-first workspace** – Split layout keeps the PDF on the left and threaded explanations on the right so context never leaves the screen. An annotation toolbar lets learners draw colored regions that stay in sync with the sidebar.
- **Multilingual assistance** – Each profile stores a `preferred_language` (see [components/LanguageSelector.tsx](components/LanguageSelector.tsx)); translations, TTS, and audio playback default to that code via the Google Cloud Translate, Speech-to-Text, and Text-to-Speech APIs exposed by `/api/translate`, `/api/transcribe`, and `/api/tts`.
- **Rich explanations** – Students can post either text or recorded audio (captured in-browser via [components/AudioRecorder.tsx](components/AudioRecorder.tsx)), optionally linking the explanation to an annotation on the PDF page.
- **Reactions & reputation** – The "This helped me" control under every explanation aggregates crowd feedback so high-signal answers surface first.
- **Threaded follow-ups** – Learners can reply to any explanation with text or audio to keep problem-solving context localized.
- **Dark mode & theming** – Powered by `next-themes` and Tailwind v4 variants for comfortable day/night reading (see [app/globals.css](app/globals.css)).

## Tech Stack
- **Framework**: Next.js App Router (React 18, Server Components, Turbopack)
- **Styling**: Tailwind CSS v4 + dark-mode variants
- **Data**: Supabase (Auth, Postgres, Storage, RLS)
- **PDF Rendering**: `react-pdf` backed by `pdf.worker.min.mjs`
- **Media/AI**: Google Cloud Translate, Text-to-Speech, Speech-to-Text
- **State & Data Fetching**: Supabase client/server helpers with SSR cookie management

## Project Structure
```
├── app/
│   ├── api/
│   │   ├── transcribe/route.ts      # Speech-to-Text proxy
│   │   ├── translate/route.ts       # Translation proxy
│   │   ├── tts/route.ts             # Text-to-Speech proxy
│   │   └── reactions | threads      # Social signals + discussions
│   ├── course/[courseId]/doc/[docId]/page.tsx  # Split PDF + panel experience
│   ├── dashboard/page.tsx           # Course/document entry point
│   └── auth/page.tsx                # Supabase auth UI
├── components/
│   ├── PDFViewer.tsx                # Rendering, annotation drawing, hover linking
│   ├── SidePanel.tsx                # Explanation list + creation form
│   ├── ExplanationCard.tsx          # Translation, TTS, reactions, threads
│   ├── LanguageSelector.tsx         # Persisted language preference control
│   └── AudioRecorder.tsx            # Web Audio recorder used in forms
├── docs/
│   ├── schema.sql                   # Fresh database bootstrap (profiles, reactions, threads, ...)
│   └── annotation-migration.sql     # Safe ALTERs for existing databases
└── lib/
    ├── supabase-client.ts          # Browser client
    ├── supabase-server.ts          # RSC/middleware client
    └── annotations.ts              # Shared color + math helpers
```

## Getting Started

### Prerequisites
- Node.js 20+
- npm 10+
- Supabase project (or Postgres + Storage configured the same way)
- Google Cloud project with the Translate, Text-to-Speech, and Speech-to-Text APIs enabled

### Installation
```bash
git clone <repo>
cd moodle_layer
npm install
```

### Environment Variables
Create `.env.local` and provide the following values:

| Variable | Description |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL (anon access) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon/public API key |
| `GOOGLE_CLOUD_API_KEY` | Server key authorized for Translate, Speech-to-Text, and Text-to-Speech |

> Server components pull cookies via [lib/supabase-server.ts](lib/supabase-server.ts), so the anon key must allow cookie-based session refresh.

### Database Setup
For a fresh Supabase instance run:

```sql
-- Supabase SQL Editor
\i docs/schema.sql
```

If you already have the earlier schema applied, run only the additive migration (annotations, reactions, threads) from [docs/annotation-migration.sql](docs/annotation-migration.sql).

### Development Workflow
```bash
# Start dev server with hot reload
npm run dev

# Type-check & produce optimized build
npm run build
```

During development keep `/public/pdf.worker.min.mjs` in sync with the React-PDF version; `PDFViewer` references it directly.

## Key Flows & Components
- **Split learning surface** – [app/course/[courseId]/doc/[docId]/page.tsx](app/course/%5BcourseId%5D/doc/%5BdocId%5D/page.tsx) wires the 70/30 layout, annotation toolbar, and passes hover/selection state between [components/PDFViewer.tsx](components/PDFViewer.tsx) and [components/SidePanel.tsx](components/SidePanel.tsx).
- **Explanation authoring** – Side panel forms support text input, audio uploads, and optional annotation metadata. Successful submissions invalidate the Supabase query and refresh the PDF overlay.
- **Translation & narration** – [components/TranslateButton.tsx](components/TranslateButton.tsx) caches translations inside the `translations` table, while the TTS buttons call `/api/tts` and stream audio back to the user.
- **Social signals** – Reactions and threaded replies live entirely in [components/ExplanationCard.tsx](components/ExplanationCard.tsx), which coordinates with `/api/reactions` and `/api/threads`.
- **Language preference** – The reusable selector writes `preferred_language` on `profiles`, ensuring every downstream call automatically targets the learner’s language.

## Troubleshooting
- **"Google Cloud API key not configured"** – Ensure `GOOGLE_CLOUD_API_KEY` is present on both server and build environments.
- **Supabase auth errors** – The server helper mutates cookies; if you see "setAll is not a function" ensure you are on Next.js 13.4+ (App Router) and not calling it inside non-RSC contexts.
- **Missing annotation columns** – Re-run [docs/annotation-migration.sql](docs/annotation-migration.sql) in the Supabase SQL editor.

## Contributing
1. Fork & clone
2. Create a branch (`feat/xyz`)
3. Add/adjust SQL migrations alongside code changes
4. Run `npm run build`
5. Commit + open a PR explaining the user story and any Supabase steps

---

Made with ❤️ for collaborative learning cohorts.