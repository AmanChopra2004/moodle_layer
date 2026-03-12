
---

## 8. User Flows

### 8.1 New User Flow
1. Land on `/` → Click "Get Started"
2. Sign up with email + password
3. Set display name + preferred language
4. Redirected to `/dashboard`

### 8.2 Create Course Flow
1. On `/dashboard` → Click "Create Course"
2. Enter course name → Submit
3. Course created with auto-generated join code
4. Share join code with classmates

### 8.3 Join Course Flow
1. On `/dashboard` → Click "Join Course"
2. Enter 6-character join code → Submit
3. Enrolled → course appears in dashboard

### 8.4 Add Document Flow
1. On `/course/[id]` → Click "Add Document"
2. Paste Google Drive or Moodle PDF URL
3. Enter document title → Submit
4. Document appears in course document list

### 8.5 View & Annotate Flow
1. Click on a document → opens `/course/[id]/doc/[docId]`
2. PDF loads on left, side panel on right
3. Navigate pages → side panel updates to show that page's explanations
4. Click "Type" → write text → Submit
5. Click "Record" → record audio → Stop → auto-transcribed → saved
6. Other students' explanations visible with translate/playback controls

### 8.6 Translation Flow
1. See an explanation in another language
2. Click "Translate" → API translates to preferred language → cached
3. For audio: click "Play in [Language]" → STT → Translate → TTS → playback

---

## 9. File Structure

I'm in read-only mode so I can't create files directly. Here's the full PRD — copy it into a new file at moodle_layer/PRD.md:

┌──────────────────────────────────────────┐
│ Next.js App (Vercel) │
│ ┌─────────────┐ ┌──────────────────┐ │
│ │ PDF Viewer │ │ Side Panel │ │
│ │ (react-pdf) │ │ (explanations) │ │
│ └─────────────┘ └──────────────────┘ │
│ │ API Routes (/api/*) │
│ │ ┌──────────────────────┐ │
│ ├──│ /api/transcribe │──→ Google Cloud STT
│ ├──│ /api/translate │──→ Google Cloud Translate
│ ├──│ /api/tts │──→ Google Cloud TTS
│ │ └──────────────────────┘ │
└─────────┼────────────────────────────────┘
│
┌─────▼──────────────────────┐
│ Supabase (free tier) │
│ ┌──────────┐ ┌─────────┐ │
│ │ Postgres │ │ Auth │ │
│ │ (data) │ │ (login) │ │
│ ├──────────┤ ├─────────┤ │
│ │ Storage │ │Realtime │ │
│ │ (audio/ │ │(live │ │
│ │ video) │ │ feed) │ │
│ └──────────┘ └─────────┘ │
└────────────────────────────┘

┌──────────────────────────────────────────────────────────────┐
│ Toolbar: [← Back] [Course: CS101] [Doc: Lecture 3] [🌐 EN] │
├────────────────────────────────┬─────────────────────────────┤
│ │ EXPLANATIONS (Page 4) │
│ │ │
│ │ ┌─ Sarah (EN) ───────────┐│
│ │ │ "The integral here..." ││
│ │ │ 🌐 Translate ││
│ │ └─────────────────────────┘│
│ PDF PAGE │ │
│ (react-pdf) │ ┌─ Raj (HI → EN) ────────┐│
│ │ │ "This is the same as ││
│ │ │ the Riemann sum..." ││
│ │ │ 🔊 Original 🔊 English ││
│ │ └─────────────────────────┘│
│ │ │
│ │ ┌─ Add Explanation ───────┐│
│ │ │ [📝 Type] [🎤 Record] ││
│ │ └─────────────────────────┘│
│ [◀ Prev] Page 4 / 20 [▶] │ │
└────────────────────────────────┴─────────────────────────────┘

moodle_layer/
├── app/
│ ├── layout.tsx
│ ├── page.tsx # Landing page
│ ├── auth/
│ │ └── page.tsx # Login / Signup
│ ├── dashboard/
│ │ └── page.tsx # Course list
│ ├── course/
│ │ └── [courseId]/
│ │ ├── page.tsx # Document list
│ │ └── doc/
│ │ └── [docId]/
│ │ └── page.tsx # PDF viewer + side panel
│ └── api/
│ ├── transcribe/route.ts # Google Cloud STT
│ ├── translate/route.ts # Google Cloud Translate
│ └── tts/route.ts # Google Cloud TTS
├── components/
│ ├── PDFViewer.tsx
│ ├── SidePanel.tsx
│ ├── ExplanationCard.tsx
│ ├── AudioRecorder.tsx
│ ├── TranslateButton.tsx
│ └── LanguageSelector.tsx
├── lib/
│ ├── supabase-client.ts # Browser client
│ ├── supabase-server.ts # Server client
│ └── pdf-utils.ts # URL conversion helpers
├── .env.local
├── .gitignore
├── package.json
├── tailwind.config.ts
├── tsconfig.json
└── next.config.js


---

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

---

## 11. Success Metrics (Demo Day)

- A student can sign up, create a course, and share the join code
- Another student joins the course and sees the same documents
- Both can view a PDF and see each other's text explanations per page
- Audio explanations are transcribed and displayed
- A text explanation in Spanish is auto-translated to English
- An audio explanation in Hindi is played back in English (voice-to-voice)
- The demo tells the story: *"No student left behind because of language"*