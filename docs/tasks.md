# Moodle Layer — Engineering Tasks

Tasks are ordered for strict incremental building. Each task's dependencies are satisfied by earlier tasks in the list. Independent tasks within a phase can be parallelized.

---

## Phase 1: Project Setup

### Task 1: Initialize Next.js project with TypeScript and Tailwind CSS
**Description:** Scaffold a new Next.js 14+ project with the App Router, TypeScript, and Tailwind CSS. Configure `tsconfig.json`, `tailwind.config.ts`, and `next.config.js`.
**Files/Modules:** `package.json`, `tsconfig.json`, `tailwind.config.ts`, `next.config.js`, `app/layout.tsx`, `app/globals.css`
**Dependencies:** None

### Task 2: Configure environment variables and `.env.local` template
**Description:** Create `.env.local.example` with all required environment variable placeholders (Supabase URL, anon key, service role key, Google Cloud API key). Add `.env.local` to `.gitignore`.
**Files/Modules:** `.env.local.example`, `.gitignore`
**Dependencies:** Task 1

### Task 3: Install and configure Supabase client libraries
**Description:** Install `@supabase/supabase-js` and `@supabase/ssr`. Create the browser client (`lib/supabase-client.ts`) and server client (`lib/supabase-server.ts`) using environment variables.
**Files/Modules:** `lib/supabase-client.ts`, `lib/supabase-server.ts`, `package.json`
**Dependencies:** Task 2

### Task 4: Set up root layout with global styles and metadata
**Description:** Configure `app/layout.tsx` with HTML structure, Tailwind base styles, font loading, and page metadata. Add a basic shared layout shell (header placeholder).
**Files/Modules:** `app/layout.tsx`, `app/globals.css`
**Dependencies:** Task 1

### Task 5: Create Supabase database schema SQL
**Description:** Write the SQL migration file for all tables: `profiles`, `courses`, `enrollments`, `documents`, `explanations`, `translations`. Include indexes and foreign keys.
**Files/Modules:** `docs/schema.sql` (or `supabase/migrations/`)
**Dependencies:** Task 3

### Task 6: Create Supabase RLS policies SQL
**Description:** Write SQL for Row-Level Security policies on all tables. Profiles: own read/update. Courses: enrolled read. Enrollments: own read/insert. Documents & explanations: enrolled member read/insert. Translations: authenticated read/insert.
**Files/Modules:** `docs/schema.sql` (append) or `supabase/migrations/`
**Dependencies:** Task 5

### Task 7: Create Supabase Storage bucket for audio files
**Description:** Write SQL / instructions to create an `audio` storage bucket in Supabase with appropriate policies (authenticated upload, enrolled member read).
**Files/Modules:** `docs/schema.sql` (append)
**Dependencies:** Task 5

### Task 8: Install and configure react-pdf
**Description:** Install `react-pdf` and configure the PDF.js worker (copy worker to `public/` or use CDN). Create the `PDFViewer` component stub.
**Files/Modules:** `components/PDFViewer.tsx`, `package.json`, `next.config.js`
**Dependencies:** Task 1

### Task 9: Create PDF URL utility helpers
**Description:** Create `lib/pdf-utils.ts` with helpers to convert Google Drive share links and Moodle URLs into directly embeddable PDF URLs.
**Files/Modules:** `lib/pdf-utils.ts`
**Dependencies:** Task 1

---

## Phase 2: Core Backend

### Task 10: Build the landing page
**Description:** Create the `/` landing page with app branding, brief description, and a "Get Started" button linking to `/auth`.
**Files/Modules:** `app/page.tsx`
**Dependencies:** Task 4

### Task 11: Implement Supabase Auth helpers and middleware
**Description:** Create auth helper functions for getting the current user session on both client and server. Set up Next.js middleware to protect authenticated routes (`/dashboard`, `/course/*`).
**Files/Modules:** `lib/supabase-server.ts`, `middleware.ts`
**Dependencies:** Task 3, Task 6

### Task 12: Build sign-up page
**Description:** Create the `/auth` page with a sign-up form (email, password, display name, preferred language). On submit, call Supabase Auth `signUp`, then insert a `profiles` row, and redirect to `/dashboard`.
**Files/Modules:** `app/auth/page.tsx`
**Dependencies:** Task 11

### Task 13: Build sign-in page
**Description:** Add a sign-in form to the `/auth` page (toggle between sign-up and sign-in). On submit, call Supabase Auth `signInWithPassword` and redirect to `/dashboard`.
**Files/Modules:** `app/auth/page.tsx`
**Dependencies:** Task 12

### Task 14: Add auth redirect logic
**Description:** Ensure unauthenticated users are redirected to `/auth` when visiting protected routes. Ensure authenticated users are redirected from `/auth` to `/dashboard`.
**Files/Modules:** `middleware.ts`, `app/auth/page.tsx`
**Dependencies:** Task 11, Task 13

### Task 15: Add sign-out functionality
**Description:** Add a sign-out button in the app header/toolbar. On click, call Supabase `signOut` and redirect to `/`.
**Files/Modules:** `app/layout.tsx` or shared header component
**Dependencies:** Task 11

### Task 16: Build `/api/transcribe` route
**Description:** Create the POST route handler. Accept an audio URL, download the audio from Supabase Storage, send it to Google Cloud STT, and return the transcription text. Validate input and handle errors.
**Files/Modules:** `app/api/transcribe/route.ts`
**Dependencies:** Task 3

### Task 17: Build `/api/translate` route
**Description:** Create the POST route handler. Accept text, source language, and target language. Call Google Cloud Translate API and return translated text. Validate input.
**Files/Modules:** `app/api/translate/route.ts`
**Dependencies:** Task 3

### Task 18: Build `/api/tts` route
**Description:** Create the POST route handler. Accept text and target language. Call Google Cloud TTS API and return base64-encoded audio. Validate input.
**Files/Modules:** `app/api/tts/route.ts`
**Dependencies:** Task 3

### Task 19: Implement create course logic
**Description:** Create a server action or client-side Supabase call to insert a course row with a random 6-character join code and auto-enroll the creator.
**Files/Modules:** `lib/courses.ts` or inline in dashboard page
**Dependencies:** Task 5, Task 11

### Task 20: Implement join course logic
**Description:** Create logic to look up a course by join code and insert an enrollment row for the current user. Handle invalid/duplicate join attempts.
**Files/Modules:** `lib/courses.ts` or inline in dashboard page
**Dependencies:** Task 19

### Task 21: Implement add document logic
**Description:** Create logic to insert a document row (course_id, title, pdf_url, added_by) into the `documents` table, scoped by course enrollment.
**Files/Modules:** `lib/documents.ts` or inline in course page
**Dependencies:** Task 5, Task 11

---

## Phase 3: Frontend

### Task 22: Build dashboard page — course list
**Description:** Create the `/dashboard` page. Fetch and display all courses the user is enrolled in. Show course name and join code for each.
**Files/Modules:** `app/dashboard/page.tsx`
**Dependencies:** Task 11, Task 19

### Task 23: Build dashboard — create course modal/form
**Description:** Add a "Create Course" button to the dashboard that opens a form/modal. On submit, create the course and refresh the course list. Display the generated join code.
**Files/Modules:** `app/dashboard/page.tsx`, `components/CreateCourseForm.tsx` (optional)
**Dependencies:** Task 22, Task 19

### Task 24: Build dashboard — join course modal/form
**Description:** Add a "Join Course" button to the dashboard that opens a form/modal. User enters a 6-character join code. On submit, enroll and refresh the list. Show error if code is invalid.
**Files/Modules:** `app/dashboard/page.tsx`, `components/JoinCourseForm.tsx` (optional)
**Dependencies:** Task 22, Task 20

### Task 25: Build LanguageSelector component
**Description:** Create the `LanguageSelector` component for the toolbar. Displays the user's preferred language and allows changing it (updates `profiles` table).
**Files/Modules:** `components/LanguageSelector.tsx`
**Dependencies:** Task 11

### Task 26: Build course page — document list
**Description:** Create the `/course/[courseId]` page. Fetch and display all documents for the course. Show document title and link to the doc viewer page.
**Files/Modules:** `app/course/[courseId]/page.tsx`
**Dependencies:** Task 21, Task 22

### Task 27: Build course page — add document form
**Description:** Add an "Add Document" button/form to the course page. User provides a PDF URL and title. On submit, insert the document and refresh the list. Use PDF URL helpers to normalize input.
**Files/Modules:** `app/course/[courseId]/page.tsx`
**Dependencies:** Task 26, Task 21, Task 9

### Task 28: Build PDFViewer component with page navigation
**Description:** Implement the `PDFViewer` component: load a PDF from URL, render the current page, and provide prev/next buttons with a page number indicator.
**Files/Modules:** `components/PDFViewer.tsx`
**Dependencies:** Task 8

### Task 29: Build AudioRecorder component
**Description:** Create the `AudioRecorder` component using the MediaRecorder API. Record audio, show recording state, and on stop, return the audio blob. Standalone UI component with no backend dependencies.
**Files/Modules:** `components/AudioRecorder.tsx`
**Dependencies:** Task 1

### Task 30: Build the document viewer page layout
**Description:** Create the `/course/[courseId]/doc/[docId]` page with a split layout: PDFViewer on the left, SidePanel placeholder on the right. Include a toolbar with back button, course name, document title, and LanguageSelector.
**Files/Modules:** `app/course/[courseId]/doc/[docId]/page.tsx`
**Dependencies:** Task 28, Task 25, Task 26

### Task 31: Build ExplanationCard component
**Description:** Create the `ExplanationCard` component. Display author name, language, content text, and conditional translate/audio playback control placeholders.
**Files/Modules:** `components/ExplanationCard.tsx`
**Dependencies:** Task 30

### Task 32: Build SidePanel component — display explanations
**Description:** Create the `SidePanel` component. Fetch and display all explanations for the current document and page number. Render each as an `ExplanationCard`.
**Files/Modules:** `components/SidePanel.tsx`
**Dependencies:** Task 31

### Task 33: Build text explanation submission form
**Description:** Add a text input area in the SidePanel. User types an explanation and submits. Insert into the `explanations` table with type `text` and refresh the list.
**Files/Modules:** `components/SidePanel.tsx`
**Dependencies:** Task 32

---

## Phase 4: Integrations

### Task 34: Implement audio upload and transcription flow
**Description:** When audio recording stops, upload the blob to Supabase Storage, call `/api/transcribe` with the audio URL, and save the explanation (type `audio`, content = transcription, audio_url = storage URL). Wire AudioRecorder into the SidePanel.
**Files/Modules:** `components/AudioRecorder.tsx`, `components/SidePanel.tsx`
**Dependencies:** Task 29, Task 16, Task 7, Task 32

### Task 35: Build TranslateButton component
**Description:** Create the `TranslateButton` component. On click, call `/api/translate` with the explanation text and user's preferred language. Display translated text inline. Cache the result in the `translations` table.
**Files/Modules:** `components/TranslateButton.tsx`
**Dependencies:** Task 17, Task 31

### Task 36: Implement voice-to-voice translation flow
**Description:** Add a "Play in [Language]" button to audio ExplanationCards. On click, get the transcription → call `/api/translate` → call `/api/tts` → play the returned audio in the browser.
**Files/Modules:** `components/ExplanationCard.tsx`
**Dependencies:** Task 35, Task 18

### Task 37: Add translation caching
**Description:** Before calling `/api/translate` or `/api/tts`, check the `translations` table for a cached result. If found, use the cached translation/audio. If not, call the API and store the result.
**Files/Modules:** `components/TranslateButton.tsx`, `components/ExplanationCard.tsx`
**Dependencies:** Task 35, Task 36

---

## Phase 5: Polish & Testing

### Task 38: Add loading states and error handling to all pages
**Description:** Add loading skeletons/spinners to dashboard, course page, and document viewer. Add error boundaries and user-friendly error messages for failed API calls.
**Files/Modules:** All page and component files
**Dependencies:** Tasks 22–37

### Task 39: Responsive layout and mobile adjustments
**Description:** Ensure the split PDF/SidePanel layout stacks vertically on small screens. Test and adjust Tailwind breakpoints across all pages.
**Files/Modules:** `app/course/[courseId]/doc/[docId]/page.tsx`, `components/PDFViewer.tsx`, `components/SidePanel.tsx`
**Dependencies:** Task 30

### Task 40: End-to-end smoke test documentation
**Description:** Write a manual E2E test script covering: sign up → create course → join course (second user) → add document → view PDF → add text explanation → translate → record audio → voice-to-voice playback.
**Files/Modules:** `docs/e2e-test-script.md`
**Dependencies:** All previous tasks
