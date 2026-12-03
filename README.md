# College Info — AI College Chatbot

A single web app for **Bangalore College of Engineering and Technology (BCET)** that answers student questions about **classes, timetables, sports, cultural events and the academic calendar**, grounded in data the college admin publishes.

Students pick their department (no login) and chat. Admins sign in to a hidden portal and update timetables, events, calendar entries, and upload notices (PDFs, photos, DOCX, text) that the AI can read.

College data (departments, profile, contact) is seeded from <https://bcet.co.in>.

**Design:** cream, navy and blue palette (paper `#F5F1E8`, ink `#0E1626`, brand `#2F6BFF`) with frosted-glass surfaces, a layered gradient + grid background, a large college-name hero, and a logo-based loading animation. Formal and calm, not playful.

---

## Features

**Student side**
- Department picker (CSE, ISE, AIML, ECE, EEE, MBA) + semester (1–8) — saved on the device
- Conversational chat with streaming answers
- Answers grounded in the semester timetable, announcements, events and calendar
- Reasons about questions like *"Can I come to the 4th class?"*
- **Academic calendar** view where every dated announcement is marked automatically
- Sidebar with today's classes, upcoming events and calendar
- Fully responsive (phone + desktop)

**Admin side** (`/admin`)
- Unique ID + password login (HMAC-signed session cookie)
- Department + semester selector that scopes every screen
- **Subjects** — code, name, teacher and room per semester
- **Timetable** — periods, rooms and activities (Library, Sports, Mini Project) per semester
- **Announcements** — notices, events, sports, cultural, exams, holidays and deadlines, scoped to the college, a department or a semester
- **Calendar** — month view that marks every dated announcement automatically
- **Files** — upload PDFs, photos, DOCX, text or CSV, scoped the same way, and the AI can search them
- Dashboard with live counts and AI status
- **Settings** tab showing the admin login and the college profile

**AI**
- Google Gemini for chat and embeddings
- Retrieval-augmented generation (RAG) over uploaded documents
- Structured context injection for exact timetable/event answers
- Graceful **offline mode** when no API key is set: timetable, event and calendar answers still work, plus keyword search over uploaded text documents

---

## Quick start

```bash
npm install
cp .env.example .env.local   # then edit it
npm run dev
```

Open http://localhost:3000

- Student app: `/`
- Admin portal: `/admin` (demo login `admin` / `college2026`)

The SQLite database is created and seeded automatically on first run at `data/college.db` with BCET's departments, courses, sample events and calendar. The demo admin login is also shown inside **Admin → Settings**.

### Enable the AI

1. Get a free key at <https://aistudio.google.com/apikey>
2. Put it in `.env.local`:

```env
GEMINI_API_KEY=your-key-here
GEMINI_MODEL=gemini-3.5-flash-lite
GEMINI_FALLBACK_MODELS=gemini-flash-lite-latest,gemini-flash-latest
GEMINI_EMBED_MODEL=gemini-embedding-001
```

3. Restart the dev server.

`GEMINI_MODEL` is tried first; if it is unavailable (503/404) the app automatically retries the models in `GEMINI_FALLBACK_MODELS`, so a busy model doesn't take the chatbot down.

Without a key the app runs in offline mode — everything works except free-form conversational reasoning and PDF/image transcription.

### Change the admin credentials

Edit `.env.local` **before** deploying:

```env
ADMIN_ID=your-id
ADMIN_PASSWORD=a-strong-password
ADMIN_SESSION_SECRET=a-long-random-string
```

Generate a secret with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

---

## How it works

```
Student browser
   │  POST /api/chat  { department, messages }
   ▼
Next.js route handler
   ├─ buildStructuredContext()  → today's classes, events, calendar (SQLite)
   ├─ retrieve(question)        → top-k document chunks (embeddings + cosine)
   ├─ buildSystemPrompt()       → strict grounding rules + context
   └─ Gemini generateContentStream() → streamed answer
```

**Document pipeline**

```
upload → extractText()
           ├─ .txt/.md/.csv/.json  → read directly
           ├─ .docx                → mammoth
           └─ .pdf / image         → Gemini multimodal transcription
       → chunkText() (~1100 chars, 180 overlap)
       → embedBatch() (Gemini embeddings)
       → chunks table (embedding stored as JSON)
```

Retrieval blends vector similarity with a keyword score, so it still returns useful chunks in offline mode.

---

## Project structure

```
src/
  app/
    page.tsx                     student app
    admin/page.tsx               admin dashboard
    admin/login/page.tsx         admin login
    api/
      chat/route.ts              streaming chat endpoint
      departments/route.ts       public department list
      overview/route.ts          sidebar data
      admin/…                    auth + CRUD + upload endpoints
  components/
    StudentApp.tsx               chat UI
    DepartmentPicker.tsx
    admin/                       dashboard + tabs
  lib/
    db.ts                        schema, migration, seed
    chat.ts                      context building + system prompt + mock answers
    gemini.ts                    Gemini client (chat, embeddings, vision)
    extract.ts                   file → text
    rag.ts                       chunking, indexing, retrieval
    auth.ts                      admin session + credentials
data/college.db                  SQLite database (gitignored)
```

---

## Data model

| Table | Purpose |
|---|---|
| `departments` | Department codes and names |
| `subjects` | Subject code, name, teacher and room per department + semester |
| `timetable` | Department + semester + subject/activity + day + period + times + room |
| `announcements` | Title, body, category, date, location, scoped to college / department / semester |
| `documents` | Uploaded file metadata, scope, status, extracted text |
| `chunks` | Document chunks + embeddings |

---

## Deployment notes

- **Persistent disk required.** SQLite lives in `data/`. On a serverless platform without a persistent volume, use a VPS (Render, Railway, Fly.io with a volume, or any small VM) or swap SQLite for Postgres.
- Set all env vars from `.env.example` in your host's dashboard.
- Build and run:

```bash
npm run build
npm start
```

- Put it behind HTTPS (Caddy, Nginx, or your host's TLS). The session cookie is marked `secure` in production.
- Back up `data/college.db` regularly.

---

## Security notes

- Admin credentials are env-based, not stored in the DB. Change the defaults.
- Sessions are signed with `ADMIN_SESSION_SECRET` and expire after 12 hours.
- All admin API routes verify the session server-side.
- Uploads are capped at 20 MB.
- Student chat collects no personal data; department choice is stored in `localStorage` only.

---

## Roadmap ideas

- Attendance / marks integration
- WhatsApp or Telegram bot on the same backend
- Push notifications for new notices
- Multi-college / multi-tenant support
- Admin audit log
- Voice input
