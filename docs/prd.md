# Moodle Layer — Product Requirements Document

## 1. Overview

Moodle Layer is a collaborative, multilingual learning platform where students can view course documents (PDFs), annotate them with text and audio explanations on a per-page basis, and translate explanations across languages in real time. The core thesis is **"No student left behind because of language."**

The application is built as a Next.js web app deployed on Vercel, backed by Supabase (Postgres, Auth, Storage, Realtime) and Google Cloud APIs for speech-to-text, translation, and text-to-speech.

## 2. Goals

- Enable students to collaboratively annotate PDF documents with text and audio explanations.
- Break language barriers by providing automatic text translation and voice-to-voice translation.
- Provide a simple course-based organizational model with join codes for easy onboarding.
- Deliver a working demo that tells the story: *"No student left behind because of language."*

## 3. Users

| Role | Description |
|---|---|
| **Student** | Primary user. Signs up, joins/creates courses, views documents, adds explanations (text or audio), and consumes translated explanations from peers. |

All users share the same role. There is no admin or instructor distinction in the current scope.

## 4. Features

### 4.1 Authentication
- Email + password sign-up and sign-in via Supabase Auth.
- User profile with display name and preferred language.

### 4.2 Course Management
- Create a course (auto-generates a 6-character join code).
- Join a course using a join code.
- Dashboard listing all enrolled courses.

### 4.3 Document Management
- Add documents to a course by pasting a Google Drive or Moodle PDF URL.
- Enter a document title on submission.
- List all documents within a course.

### 4.4 PDF Viewing
- In-browser PDF rendering via `react-pdf`.
- Page-by-page navigation with page indicator.

### 4.5 Explanations (Annotations)
- **Text explanations**: Type and submit a text explanation for the current PDF page.
- **Audio explanations**: Record audio in-browser, auto-transcribe via Google Cloud STT, and save both the audio file and transcription.
- Explanations are scoped per page and visible to all course members.

### 4.6 Translation
- **Text translation**: Click "Translate" on any explanation to translate it to the user's preferred language via Google Cloud Translate. Translations are cached.
- **Voice-to-voice translation**: For audio explanations, click "Play in [Language]" to trigger STT → Translate → TTS pipeline and play back synthesized audio in the target language.

### 4.7 Realtime Updates (Stretch)
- Live feed of new explanations via Supabase Realtime subscriptions.

### 4.8 Video Upload & Playback (Stretch)
- Upload and play back video explanations.

### 4.9 Reactions (Stretch)
- "This helped me" reaction on explanations.

### 4.10 AI Summary (Stretch)
- AI-generated summary of explanations per page.

## 5. Functional Requirements

### FR-1: User Registration & Authentication
- Users can sign up with email and password.
- Users can sign in and sign out.
- Users set a display name and preferred language during onboarding.
- Auth state is persisted across sessions.

### FR-2: Course CRUD
- Users can create a course (name required); system generates a unique 6-character join code.
- Users can join a course by entering a valid join code.
- Dashboard displays all courses the user is enrolled in.

### FR-3: Document Management
- Users can add a document to a course by providing a PDF URL (Google Drive or Moodle) and a title.
- Documents are listed on the course page.

### FR-4: PDF Viewer
- PDF is rendered in-browser from the provided URL.
- Users can navigate between pages (previous/next).
- Current page number is displayed.

### FR-5: Text Explanations
- Users can submit a text explanation for the currently viewed page.
- All explanations for the current page are displayed in a side panel.
- Explanations show the author's display name and language.

### FR-6: Audio Explanations
- Users can record audio in-browser.
- On stop, the audio is uploaded to Supabase Storage.
- The audio is sent to Google Cloud STT for transcription.
- The transcription is saved alongside the audio URL as an explanation.

### FR-7: Text Translation
- Users can click "Translate" on any text explanation.
- The system calls Google Cloud Translate to translate to the user's preferred language.
- Translated text is cached to avoid redundant API calls.

### FR-8: Voice-to-Voice Translation
- Users can click "Play in [Language]" on an audio explanation.
- The system runs: STT (if not already transcribed) → Translate → TTS.
- The synthesized audio is played back to the user.

## 6. Non-Functional Requirements

| Requirement | Target |
|---|---|
| **Hosting** | Vercel (frontend + API routes) |
| **Database** | Supabase Postgres (free tier) |
| **Auth** | Supabase Auth |
| **File Storage** | Supabase Storage (audio/video blobs) |
| **Realtime** | Supabase Realtime (stretch) |
| **Speech-to-Text** | Google Cloud STT API |
| **Translation** | Google Cloud Translate API |
| **Text-to-Speech** | Google Cloud TTS API |
| **Framework** | Next.js (App Router) |
| **Styling** | Tailwind CSS |
| **PDF Rendering** | react-pdf |
| **Performance** | PDF pages load within 2 seconds on broadband |
| **Security** | API keys stored server-side only; Supabase RLS enabled on all tables |
| **Scalability** | Designed for classroom-scale (tens of concurrent users) |

## 7. User Flows

### 7.1 New User Flow
1. Land on `/` → Click "Get Started"
2. Sign up with email + password
3. Set display name + preferred language
4. Redirected to `/dashboard`

### 7.2 Create Course Flow
1. On `/dashboard` → Click "Create Course"
2. Enter course name → Submit
3. Course created with auto-generated join code
4. Share join code with classmates

### 7.3 Join Course Flow
1. On `/dashboard` → Click "Join Course"
2. Enter 6-character join code → Submit
3. Enrolled → course appears in dashboard

### 7.4 Add Document Flow
1. On `/course/[id]` → Click "Add Document"
2. Paste Google Drive or Moodle PDF URL
3. Enter document title → Submit
4. Document appears in course document list

### 7.5 View & Annotate Flow
1. Click on a document → opens `/course/[id]/doc/[docId]`
2. PDF loads on left, side panel on right
3. Navigate pages → side panel updates to show that page's explanations
4. Click "Type" → write text → Submit
5. Click "Record" → record audio → Stop → auto-transcribed → saved
6. Other students' explanations visible with translate/playback controls

### 7.6 Translation Flow
1. See an explanation in another language
2. Click "Translate" → API translates to preferred language → cached
3. For audio: click "Play in [Language]" → STT → Translate → TTS → playback

## 8. UI Layout

```
┌──────────────────────────────────────────────────────────────┐
│ Toolbar: [← Back] [Course: CS101] [Doc: Lecture 3] [🌐 EN] │
├────────────────────────────────┬─────────────────────────────┤
│                                │ EXPLANATIONS (Page 4)       │
│                                │                             │
│                                │ ┌─ Sarah (EN) ───────────┐ │
│                                │ │ "The integral here..." │ │
│                                │ │ 🌐 Translate           │ │
│                                │ └─────────────────────────┘ │
│         PDF PAGE               │                             │
│        (react-pdf)             │ ┌─ Raj (HI → EN) ────────┐ │
│                                │ │ "This is the same as   │ │
│                                │ │  the Riemann sum..."   │ │
│                                │ │ 🔊 Original 🔊 English │ │
│                                │ └─────────────────────────┘ │
│                                │                             │
│                                │ ┌─ Add Explanation ───────┐ │
│                                │ │ [📝 Type] [🎤 Record]  │ │
│                                │ └─────────────────────────┘ │
│   [◀ Prev] Page 4 / 20 [▶]   │                             │
└────────────────────────────────┴─────────────────────────────┘
```

## 9. File Structure

```
moodle_layer/
├── app/
│   ├── layout.tsx
│   ├── page.tsx                    # Landing page
│   ├── auth/
│   │   └── page.tsx                # Login / Signup
│   ├── dashboard/
│   │   └── page.tsx                # Course list
│   ├── course/
│   │   └── [courseId]/
│   │       ├── page.tsx            # Document list
│   │       └── doc/
│   │           └── [docId]/
│   │               └── page.tsx    # PDF viewer + side panel
│   └── api/
│       ├── transcribe/route.ts     # Google Cloud STT
│       ├── translate/route.ts      # Google Cloud Translate
│       └── tts/route.ts            # Google Cloud TTS
├── components/
│   ├── PDFViewer.tsx
│   ├── SidePanel.tsx
│   ├── ExplanationCard.tsx
│   ├── AudioRecorder.tsx
│   ├── TranslateButton.tsx
│   └── LanguageSelector.tsx
├── lib/
│   ├── supabase-client.ts          # Browser client
│   ├── supabase-server.ts          # Server client
│   └── pdf-utils.ts                # URL conversion helpers
├── .env.local
├── .gitignore
├── package.json
├── tailwind.config.ts
├── tsconfig.json
└── next.config.js
```

## 10. Build Order

| Phase | Tasks | Priority |
|---|---|---|
| **1** | Project scaffold (Next.js + Tailwind + Supabase client) | Must |
| **2** | Supabase schema (run SQL in dashboard) | Must |
| **3** | Auth pages (sign up, sign in, profile) | Must |
| **4** | Dashboard + Course create/join | Must |
| **5** | Document add + list | Must |
| **6** | PDF viewer page with react-pdf | Must |
| **7** | Side panel: display + create text explanations | Must |
| **8** | Audio recording + Google Cloud STT transcription | Must |
| **9** | Text translation via Google Cloud Translate | Must |
| **10** | Voice-to-voice translation (STT → Translate → TTS) | Must |
| **11** | Realtime updates via Supabase Realtime | Stretch |
| **12** | Video upload + playback | Stretch |
| **13** | Reactions / "This helped me" | Stretch |
| **14** | AI summary per page | Stretch |

## 11. Success Metrics (Demo Day)

- A student can sign up, create a course, and share the join code.
- Another student joins the course and sees the same documents.
- Both can view a PDF and see each other's text explanations per page.
- Audio explanations are transcribed and displayed.
- A text explanation in Spanish is auto-translated to English.
- An audio explanation in Hindi is played back in English (voice-to-voice).
- The demo tells the story: *"No student left behind because of language."*

## 12. Open Questions

1. **PDF proxy**: Should the server proxy PDF fetches from Google Drive / Moodle to avoid CORS issues, or rely on publicly accessible URLs?
2. **Audio format**: What audio format should the recorder produce (e.g., WebM, WAV) for optimal compatibility with Google Cloud STT?
3. **Translation caching granularity**: Cache per explanation per target language, or cache at a broader level?
4. **Rate limiting**: Should API routes for translate/transcribe/tts be rate-limited to prevent abuse of Google Cloud quotas?
5. **Offline access**: Any requirement for offline viewing of already-loaded PDFs or explanations?
6. **Accessibility**: Specific WCAG compliance targets for the PDF viewer and audio controls?
