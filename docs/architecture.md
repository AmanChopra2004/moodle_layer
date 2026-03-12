# Moodle Layer — Architecture Document

## 1. System Overview

Moodle Layer is a full-stack web application for collaborative, multilingual PDF annotation. Students view course documents, add text/audio explanations per page, and translate content across languages using Google Cloud APIs.

The system follows a **monolithic Next.js architecture** with server-side API routes acting as a thin backend layer. Supabase provides the database, auth, file storage, and realtime capabilities. Google Cloud APIs handle speech-to-text, translation, and text-to-speech.

## 2. Recommended Tech Stack

| Layer | Technology |
|---|---|
| **Framework** | Next.js 14+ (App Router) |
| **Language** | TypeScript |
| **Styling** | Tailwind CSS |
| **UI Components** | Headless UI or shadcn/ui (optional) |
| **PDF Rendering** | react-pdf |
| **Auth** | Supabase Auth |
| **Database** | Supabase Postgres |
| **File Storage** | Supabase Storage |
| **Realtime** | Supabase Realtime |
| **Speech-to-Text** | Google Cloud Speech-to-Text API |
| **Translation** | Google Cloud Translate API (v2 or v3) |
| **Text-to-Speech** | Google Cloud Text-to-Speech API |
| **Deployment** | Vercel |
| **Package Manager** | npm or pnpm |

## 3. High-Level Architecture

```mermaid
graph TD
    subgraph Client["Browser (Next.js Client)"]
        LP[Landing Page]
        Auth[Auth Pages]
        Dash[Dashboard]
        Course[Course Page]
        DocView[PDF Viewer + Side Panel]
    end

    subgraph Vercel["Vercel (Next.js Server)"]
        API_T["/api/transcribe"]
        API_TR["/api/translate"]
        API_TTS["/api/tts"]
        SSR[Server Components / Actions]
    end

    subgraph Supabase["Supabase"]
        SB_Auth[Auth]
        SB_DB[Postgres Database]
        SB_Storage[Storage - audio/video]
        SB_RT[Realtime]
    end

    subgraph Google["Google Cloud"]
        GC_STT[Speech-to-Text]
        GC_Trans[Translate]
        GC_TTS[Text-to-Speech]
    end

    Client -->|Auth requests| SB_Auth
    Client -->|Data queries| SB_DB
    Client -->|File uploads| SB_Storage
    Client -->|Subscriptions| SB_RT

    DocView -->|POST audio| API_T
    DocView -->|POST text| API_TR
    DocView -->|POST text| API_TTS

    API_T -->|gRPC/REST| GC_STT
    API_TR -->|REST| GC_Trans
    API_TTS -->|REST| GC_TTS

    SSR -->|Server client| SB_DB
```

## 4. Backend Structure

The backend is implemented entirely as **Next.js API routes** (Route Handlers) under `app/api/`. There is no separate backend server.

### API Routes

| Route | Method | Purpose |
|---|---|---|
| `/api/transcribe` | POST | Accepts audio blob, sends to Google Cloud STT, returns transcription text |
| `/api/translate` | POST | Accepts text + source/target language, returns translated text |
| `/api/tts` | POST | Accepts text + target language, returns synthesized audio (base64 or stream) |

### Server-Side Data Access

- **Supabase server client** (`lib/supabase-server.ts`): Used in Server Components and API routes to securely query the database with the service role key or user's session cookie.
- **Supabase browser client** (`lib/supabase-client.ts`): Used in Client Components for auth state, realtime subscriptions, and direct database queries scoped by RLS.

### Key Design Decisions

- **API routes proxy all Google Cloud calls**: API keys for Google Cloud never reach the client. All STT/Translate/TTS calls are routed through Next.js API routes.
- **Supabase RLS (Row-Level Security)**: All tables have RLS policies so that users can only access data for courses they are enrolled in.
- **Audio stored in Supabase Storage**: Audio blobs are uploaded directly from the client to Supabase Storage, with the resulting URL saved to the explanations table.

## 5. Frontend Structure

### Page Routing (App Router)

| Path | Component | Description |
|---|---|---|
| `/` | `app/page.tsx` | Landing page with "Get Started" CTA |
| `/auth` | `app/auth/page.tsx` | Sign up / Sign in form |
| `/dashboard` | `app/dashboard/page.tsx` | List of enrolled courses, create/join course |
| `/course/[courseId]` | `app/course/[courseId]/page.tsx` | Document list for a course |
| `/course/[courseId]/doc/[docId]` | `app/course/[courseId]/doc/[docId]/page.tsx` | PDF viewer with explanation side panel |

### Component Architecture

```
app/course/[courseId]/doc/[docId]/page.tsx
├── PDFViewer.tsx          ← Renders PDF pages, handles navigation
├── SidePanel.tsx          ← Container for explanations on current page
│   ├── ExplanationCard.tsx  ← Single explanation (text, audio, translate controls)
│   │   └── TranslateButton.tsx  ← Triggers translation API call
│   ├── AudioRecorder.tsx    ← Records audio, uploads, triggers transcription
│   └── LanguageSelector.tsx ← User's preferred language picker
```

### State Management

- **React state + URL params**: Page number stored in URL search params for shareable links.
- **Supabase client queries**: Data fetched via Supabase JS client with `useEffect` or React Server Components.
- **Realtime subscriptions** (stretch): Supabase Realtime channel for live explanation updates.

## 6. Database Design

### Tables

```mermaid
erDiagram
    profiles {
        uuid id PK "references auth.users.id"
        text display_name
        text preferred_language
        timestamptz created_at
    }

    courses {
        uuid id PK
        text name
        varchar(6) join_code "UNIQUE"
        uuid created_by FK "references profiles.id"
        timestamptz created_at
    }

    enrollments {
        uuid id PK
        uuid user_id FK "references profiles.id"
        uuid course_id FK "references courses.id"
        timestamptz enrolled_at
    }

    documents {
        uuid id PK
        uuid course_id FK "references courses.id"
        text title
        text pdf_url
        uuid added_by FK "references profiles.id"
        timestamptz created_at
    }

    explanations {
        uuid id PK
        uuid document_id FK "references documents.id"
        int page_number
        uuid author_id FK "references profiles.id"
        text content "text explanation or transcription"
        text audio_url "nullable - Supabase Storage URL"
        text language "e.g. en, es, hi"
        text type "text | audio"
        timestamptz created_at
    }

    translations {
        uuid id PK
        uuid explanation_id FK "references explanations.id"
        text target_language
        text translated_text
        text tts_audio_url "nullable - cached TTS audio"
        timestamptz created_at
    }

    profiles ||--o{ courses : "created_by"
    profiles ||--o{ enrollments : "user_id"
    courses ||--o{ enrollments : "course_id"
    courses ||--o{ documents : "course_id"
    profiles ||--o{ documents : "added_by"
    documents ||--o{ explanations : "document_id"
    profiles ||--o{ explanations : "author_id"
    explanations ||--o{ translations : "explanation_id"
```

### Row-Level Security (RLS) Policies

| Table | Policy |
|---|---|
| `profiles` | Users can read/update their own profile |
| `courses` | Readable by enrolled users; creatable by any authenticated user |
| `enrollments` | Users can read their own enrollments; insert if join code is valid |
| `documents` | Readable by enrolled course members; insertable by enrolled members |
| `explanations` | Readable by enrolled course members; insertable by enrolled members |
| `translations` | Readable by enrolled course members; insertable by any authenticated user |

## 7. API Layer Design

### POST `/api/transcribe`

**Request:**
```json
{
  "audioUrl": "https://xyz.supabase.co/storage/v1/object/public/audio/file.webm"
}
```

**Response:**
```json
{
  "transcription": "The integral here represents the area under the curve..."
}
```

**Flow:** Download audio from Supabase Storage → Send to Google Cloud STT → Return transcription.

### POST `/api/translate`

**Request:**
```json
{
  "text": "La integral aquí representa el área bajo la curva...",
  "sourceLang": "es",
  "targetLang": "en"
}
```

**Response:**
```json
{
  "translatedText": "The integral here represents the area under the curve..."
}
```

**Flow:** Receive text → Call Google Cloud Translate → Return translated text. Cache result in `translations` table.

### POST `/api/tts`

**Request:**
```json
{
  "text": "The integral here represents the area under the curve...",
  "language": "en"
}
```

**Response:**
```json
{
  "audioContent": "<base64-encoded audio>"
}
```

**Flow:** Receive text + language → Call Google Cloud TTS → Return audio as base64.

## 8. External Services & Integrations

| Service | Purpose | Auth Method |
|---|---|---|
| **Supabase** | Database, Auth, Storage, Realtime | `SUPABASE_URL` + `SUPABASE_ANON_KEY` (client), `SUPABASE_SERVICE_ROLE_KEY` (server) |
| **Google Cloud STT** | Transcribe audio recordings to text | `GOOGLE_CLOUD_API_KEY` or service account JSON |
| **Google Cloud Translate** | Translate text between languages | `GOOGLE_CLOUD_API_KEY` or service account JSON |
| **Google Cloud TTS** | Synthesize speech from translated text | `GOOGLE_CLOUD_API_KEY` or service account JSON |
| **Vercel** | Hosting & deployment | Git-based deploy |

## 9. Environment Variables

```bash
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# Google Cloud
GOOGLE_CLOUD_API_KEY=your-google-cloud-api-key
# OR for service account auth:
# GOOGLE_APPLICATION_CREDENTIALS=path/to/service-account.json

# App
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

**Security rules:**
- Variables prefixed with `NEXT_PUBLIC_` are exposed to the browser — only Supabase anon key and app URL are safe to expose.
- `SUPABASE_SERVICE_ROLE_KEY` and `GOOGLE_CLOUD_API_KEY` must remain server-side only (used in API routes, never imported in client code).
