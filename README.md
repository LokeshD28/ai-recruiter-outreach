# AI Recruiter Outreach

Generate and send **personalized recruiter outreach emails** with Claude AI.

Upload your resume, paste a job description, enter the recruiter's email and the
company name — the platform extracts your resume text, asks Claude to write a
tailored cold email, lets you preview/edit/regenerate it, and sends it straight
from your connected Gmail account. Every send is logged to an outreach history.

---

## ✨ Features

1. **Authentication** — email/password with JWT, bcrypt-hashed passwords.
2. **Dashboard** — stats, Gmail connection status, recent outreach.
3. **Resume upload (PDF)** — drag & drop, stored on disk via Multer.
4. **Resume text extraction** — `pdf-parse` pulls plain text for the AI.
5. **Job description input** — paste the full JD.
6. **Recruiter email + company name** — per-outreach targeting.
7. **Claude AI email generation** — structured, grounded, no fabrication.
8. **Email preview / edit** — edit subject & body, pick a tone, regenerate.
9. **Gmail sending** — OAuth2, sends via the Gmail API as you.
10. **Outreach history** — immutable log of every send (success or failure).
11. **Responsive SaaS UI** — Tailwind, sidebar + mobile nav, toasts, spinners.

---

## 🧱 Architecture

A **monorepo** managed with npm workspaces:

```
ai-recruiter-outreach/
├── package.json            # workspace root + orchestration scripts
├── .env.example            # reference for all environment variables
├── shared/                 # TypeScript types & constants shared by FE + BE
│   └── src/{types,constants,index}.ts
├── backend/                # Express + Prisma + Claude + Gmail API
│   ├── prisma/schema.prisma
│   ├── prisma/seed.ts
│   └── src/
│       ├── config/env.ts          # zod-validated environment
│       ├── lib/prisma.ts          # Prisma singleton
│       ├── middleware/            # auth, upload (multer), validate, errors
│       ├── validators/            # zod request schemas
│       ├── services/              # service layer (business logic)
│       │   ├── auth.service.ts
│       │   ├── resume.service.ts
│       │   ├── pdf.service.ts     # PDF text extraction
│       │   ├── claude.service.ts  # Anthropic SDK integration
│       │   ├── gmail.service.ts   # Gmail OAuth2 + send
│       │   ├── outreach.service.ts
│       │   └── serializers.ts
│       ├── controllers/           # thin HTTP handlers
│       ├── routes/                # REST endpoints
│       ├── app.ts                 # Express app wiring
│       └── index.ts               # server bootstrap
└── frontend/               # Next.js 15 App Router + Tailwind
    └── src/
        ├── app/                   # routes: /login /register /dashboard/*
        ├── components/            # UI kit + feature components
        ├── context/              # Auth + Toast providers
        └── lib/                  # typed API client, helpers
```

**Patterns used:** service-layer separation (controllers → services → Prisma),
centralized error handling with typed errors, zod validation at the edge,
a single typed API client on the frontend, and a shared types package so the
HTTP contract is type-checked on both sides.

---

## 🛠 Tech Stack

| Layer     | Tech                                                            |
| --------- | -------------------------------------------------------------- |
| Frontend  | Next.js 15 (App Router), React, TypeScript, Tailwind CSS       |
| Backend   | Node.js, Express, TypeScript                                   |
| Database  | PostgreSQL + Prisma ORM                                        |
| AI        | Anthropic Claude (`@anthropic-ai/sdk`)                         |
| Email     | Gmail API (`googleapis`, OAuth2)                               |
| Uploads   | Multer + `pdf-parse`                                           |
| Auth      | JWT (`jsonwebtoken`) + `bcryptjs`                              |
| Validation| `zod`                                                          |

---

## 🗄 Database Tables

Defined in [`backend/prisma/schema.prisma`](backend/prisma/schema.prisma):

- **users** — accounts, hashed passwords, Gmail OAuth tokens.
- **resumes** — uploaded PDFs + extracted text.
- **outreach_jobs** — one resume + JD + recruiter target.
- **generated_emails** — every Claude generation/edit, versioned.
- **outreach_history** — immutable log of each send attempt.

---

## 🚀 Running Locally

### Prerequisites

- **Node.js ≥ 20**
- **PostgreSQL ≥ 14** running locally (or a hosted connection string)
- **Anthropic API key** — https://console.anthropic.com/
- **Google OAuth credentials** (optional, required only to *send* email) — see
  [Gmail setup](#gmail-oauth-setup) below.

### 1. Install dependencies

From the repo root (installs all workspaces and builds `shared`):

```bash
npm install
```

### 2. Configure environment

**Backend** — copy and fill in:

```bash
cp backend/.env.example backend/.env
```

Set at minimum `DATABASE_URL`, `JWT_SECRET`, and `ANTHROPIC_API_KEY`.

**Frontend** — copy:

```bash
cp frontend/.env.example frontend/.env.local
```

Default `NEXT_PUBLIC_API_URL=http://localhost:4000/api` is fine for local dev.

### 3. Set up the database

Create the database, then run migrations and (optionally) seed a demo user:

```bash
createdb recruiter_outreach          # or use your own Postgres tooling
npm run prisma:generate              # generate the Prisma client
npm run prisma:migrate               # create tables (interactive: name it "init")
npm run db:seed                      # optional demo user
```

> Demo login after seeding: **demo@recruiter-outreach.dev** / **password123**

### 4. Start both apps

```bash
npm run dev
```

- Backend API → http://localhost:4000
- Frontend   → http://localhost:3000

Or run them individually: `npm run dev:backend` / `npm run dev:frontend`.

### 5. Use it

1. Register an account (or use the seeded demo user).
2. On the **Dashboard**, click **Connect Gmail** (requires Gmail setup below).
3. Go to **New Outreach** → upload a resume PDF, paste a JD, enter the
   recruiter email + company → **Generate email**.
4. Review/edit/regenerate in the preview modal → **Send email**.
5. Check **History** for the logged send.

---

## 📬 Gmail OAuth Setup

Sending email uses the Gmail API with OAuth2. Generation works without it.

1. Go to the [Google Cloud Console](https://console.cloud.google.com/) → create
   a project.
2. **APIs & Services → Library** → enable **Gmail API**.
3. **OAuth consent screen** → External → add your Google account as a **Test
   user** and add the scopes `gmail.send` and `userinfo.email`.
4. **Credentials → Create credentials → OAuth client ID → Web application**.
   - Authorized redirect URI: `http://localhost:4000/api/google/callback`
5. Copy the Client ID/Secret into `backend/.env`:

```env
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
GOOGLE_REDIRECT_URI=http://localhost:4000/api/google/callback
```

Restart the backend, then click **Connect Gmail** on the Dashboard.

---

## 🔌 API Reference

All responses use the envelope `{ "success": true, "data": ... }` or
`{ "success": false, "error": { message, code, details? } }`.
Authenticated routes require `Authorization: Bearer <token>`.

| Method | Endpoint                              | Description                       |
| ------ | ------------------------------------- | -------------------------------- |
| POST   | `/api/auth/register`                  | Create account, returns JWT      |
| POST   | `/api/auth/login`                     | Log in, returns JWT              |
| GET    | `/api/auth/me`                        | Current user                     |
| POST   | `/api/resumes`                        | Upload resume PDF (multipart)    |
| GET    | `/api/resumes`                        | List resumes                     |
| GET    | `/api/resumes/:id`                    | Resume detail (with text)        |
| DELETE | `/api/resumes/:id`                    | Delete resume                    |
| POST   | `/api/outreach/generate`              | Create job + generate email      |
| POST   | `/api/outreach/jobs/:id/regenerate`   | Regenerate (new version)         |
| PATCH  | `/api/outreach/emails/:id`            | Save edits to a generated email  |
| POST   | `/api/outreach/emails/:id/send`       | Send via Gmail, log to history   |
| GET    | `/api/outreach/jobs`                  | List outreach jobs               |
| GET    | `/api/outreach/jobs/:id`              | Job detail with versions         |
| GET    | `/api/outreach/history?page=&pageSize=` | Paginated send history         |
| GET    | `/api/outreach/stats`                 | Dashboard counters               |
| GET    | `/api/google/url`                     | Get Gmail OAuth consent URL      |
| GET    | `/api/google/callback`                | OAuth2 redirect target           |
| GET    | `/api/google/status`                  | Gmail connection status          |
| POST   | `/api/google/disconnect`              | Remove stored Gmail tokens       |
| GET    | `/api/health`                         | Health check                     |

---

## 📜 Scripts

Run from the repo root:

| Script                     | What it does                                   |
| -------------------------- | ---------------------------------------------- |
| `npm run dev`              | Run backend + frontend together                |
| `npm run dev:backend`      | Backend only (tsx watch)                       |
| `npm run dev:frontend`     | Frontend only (next dev)                       |
| `npm run build`            | Build shared, backend, and frontend            |
| `npm run prisma:generate`  | Generate the Prisma client                     |
| `npm run prisma:migrate`   | Run dev migrations                             |
| `npm run db:seed`          | Seed the demo user                             |

---

## 🔐 Notes & Production Considerations

- Resume files are stored on disk under `backend/uploads/` (gitignored). For
  production, swap `pdf.service`/`upload` storage for S3 or similar.
- Gmail refresh tokens are stored in the `users` table — encrypt these at rest
  in production and restrict DB access.
- `JWT_SECRET` must be a long random value in any non-local environment.
- The Claude prompt forces a tool call for structured output and instructs the
  model not to fabricate experience beyond the resume.

---

## 📄 License

MIT — for educational/demo use.
