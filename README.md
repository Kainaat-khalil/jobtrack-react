# JobTracker (Node + React)

Node.js + React port of [JobApplicationTracker](https://github.com/saqibkamransaif/JobApplicationTracker) (the original Laravel app), packaged for one-click deploy to Railway.

- **Backend** — Express 4, Prisma, PostgreSQL, JWT auth, Multer uploads, OpenAI-backed analysis services, pdfkit resume renderer.
- **Frontend** — React 18 + Vite + Tailwind + React Router (replacing Inertia.js).
- **Deploy** — single Railway service runs the Express server, which also serves the built React SPA.

---

## Quick start (local)

```bash
# 1. install everything (root, server, client)
npm install

# 2. copy env, edit DATABASE_URL + JWT_SECRET (+ OPENAI_API_KEY for AI features)
cp server/.env.example server/.env

# 3. push schema to your local Postgres
npx --prefix server prisma migrate dev --name init

# 4. run dev (server :8080 + client :5173 with proxy)
npm run dev
```

Open `http://localhost:5173`.

> Don't have local Postgres? Spin one up with Docker: `docker run --name jt-pg -e POSTGRES_PASSWORD=postgres -p 5432:5432 -d postgres:16`.

---

## Project layout

```
jobtracker-node/
├── server/                 Express + Prisma backend
│   ├── prisma/schema.prisma  All models (ported from Laravel migrations)
│   └── src/
│       ├── index.js          Bootstrap
│       ├── routes/           auth, jobs, analysis, suggestions, profile, cvs, resume, admin
│       ├── services/         jobAnalysis (OpenAI), resumeGeneration (OpenAI + pdfkit)
│       ├── middleware/       auth (JWT), error handler
│       └── utils/            jwt, password
├── client/                 React + Vite SPA
│   └── src/
│       ├── App.jsx           Router
│       ├── auth/             AuthContext (JWT in localStorage)
│       ├── layouts/          Sidebar layout
│       └── pages/            All pages (Dashboard, AppliedJobs, JobAnalysis, ResumeBuilder/*, Admin/*, Auth/*)
├── railway.json            Railway build/deploy config
├── nixpacks.toml           Nixpacks hints
└── Dockerfile              Optional Docker build (alternative to Nixpacks)
```

---

## Feature parity vs. Laravel original

| Feature                              | Status     | Notes                                                          |
| ------------------------------------ | ---------- | -------------------------------------------------------------- |
| Auth (register/login/me/logout)      | ✅ JWT      | Laravel Breeze sessions → stateless JWT                        |
| Job application CRUD + filtering     | ✅          | `/api/jobs/dashboard`, `/api/jobs`                            |
| Auto match-score on save             | ✅          | Calls OpenAI when `OPENAI_API_KEY` set, else stubs to 0        |
| Applied jobs (resume_generations)    | ✅          | `/api/jobs/applied` + status update                            |
| Job analysis (analyze/tailor)        | ✅          | File upload + raw match scoring + tailored cover HTML          |
| CV uploads (PDF/TXT)                 | ✅          | pdf-parse extracts text                                        |
| Suggestions + admin notifications    | ✅          |                                                                |
| Resume builder (profile/template/generate/library/edit) | ✅ basic | PDF via pdfkit. **DOCX export = TODO** (use `docx` lib)      |
| Admin dashboard / AI rules / users   | ✅          | Impersonation flow not ported (relies on session model)        |
| Email verification, password reset   | ❌ TODO    | Wire up nodemailer + token model                               |
| Pixel-perfect parity of all 22 pages | partial   | All routes exist; layouts simplified (Tailwind, no Inertia)     |

---

## Railway deployment

1. **Push this repo to GitHub** (see below).
2. Railway → **New Project → Deploy from GitHub repo** → select `JobApplicationTracker-Node`.
3. Add a **Postgres** plugin to the project. Railway will inject `DATABASE_URL` automatically.
4. Set service variables:
   - `JWT_SECRET` — long random string (`openssl rand -hex 32`)
   - `OPENAI_API_KEY` — for AI features (optional; app degrades gracefully without it)
   - `OPENAI_MODEL` — `gpt-4o-mini` (default) or any chat model
   - `NODE_ENV=production`
   - `CLIENT_ORIGIN` — leave unset (the Express server serves the SPA)
   - `PORT` — Railway sets this automatically; the app reads it
5. The build uses `nixpacks.toml` by default. If you want Docker, delete `nixpacks.toml` and Railway will pick up the `Dockerfile`.
6. After first deploy, Railway runs `prisma migrate deploy` automatically (configured in `railway.json` startCommand).

> First run with no admin user: register an account, then in Railway's database shell run
> `UPDATE users SET role='admin' WHERE email='you@example.com';`

### Health check
The deploy is configured to ping `/api/health`. It returns `{ ok: true, env: "production" }`.

---

## What's still TODO (next session)

- DOCX export in `services/resumeGeneration.js` (use `docx` package).
- Email verification + password reset flows (nodemailer + tokens table).
- Admin impersonation (decide on implementation: short-lived alt JWT or session cookie).
- Richer resume editor (structured sections instead of raw JSON).
- Test seed data — admin account, sample CV, default resume templates.

---

## Migrating data from the Laravel original

If you want to bring real data over from the original Laravel DB, the schema names match (snake_case) so you can dump the source MySQL/Postgres tables and `\copy` them straight into the Railway Postgres. The Prisma model maps every column via `@map`.
