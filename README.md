# URL Shortener with Click Analytics

A minimal link-shortener with a React dashboard — create short links (custom slug or auto-generated), redirect visitors, and view click analytics grouped by day.

---

## Quick Start

> **Prerequisites:** [Docker](https://docs.docker.com/get-docker/) and [Node.js ≥ 18](https://nodejs.org/)

```bash
# 1. Clone and enter the repo
git clone <repo-url> && cd URLshortener

# 2. Start Postgres (auto-creates tables + seeds 3 sample links)
docker compose up -d

# 3. Start the backend API (runs on http://localhost:8000)
cd backend
npm install
npm run dev

# 4. In a new terminal — start the frontend (runs on http://localhost:5173)
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173** in your browser. Done!

---

## How to Use

### Create a Short Link

1. Click **"+ Create Link"** in the nav bar (or visit `/create`).
2. Enter a **Destination URL** (required, must be a valid URL like `https://example.com`).
3. Optionally enter a **Custom slug** (3–30 alphanumeric chars, hyphens, or underscores). If left blank, an 8-character slug is auto-generated.
4. Click **"Create Link"** — you'll be redirected to the Dashboard where the new link appears.

You can also create links directly via the API:

```bash
# Auto-generated slug
curl -X POST http://localhost:8000/api/v1/links \
  -H "Content-Type: application/json" \
  -d '{"targetUrl": "https://example.com"}'

# Custom slug
curl -X POST http://localhost:8000/api/v1/links \
  -H "Content-Type: application/json" \
  -d '{"targetUrl": "https://example.com", "slug": "my-link"}'
```

### Redirect by Slug

Visit `http://localhost:8000/<slug>` in your browser (e.g., `http://localhost:8000/abc`). You'll be **302-redirected** to the target URL. Each redirect automatically records a **click event** with the timestamp and user-agent.

```bash
# Test redirect via curl
curl -v http://localhost:8000/abc
# → 302 redirect to https://example.com/page-a
```

### View Analytics

The **Dashboard** (`/`) shows all links with:

- **Total click count** displayed on each card
- **Daily clicks bar chart** (last 30 days) for each link

You can also query analytics via the API:

```bash
# Total clicks for a link
curl http://localhost:8000/api/v1/links/<link-id>/stats
# → {"totalClicks": 5}

# Daily breakdown (last 30 days)
curl http://localhost:8000/api/v1/links/<link-id>/stats/daily
# → [{"date": "2026-02-28", "clicks": 3}, ...]

# List all links (to find IDs)
curl http://localhost:8000/api/v1/links
```

### Test Validation & Error Handling

```bash
# Missing URL → 400
curl -X POST http://localhost:8000/api/v1/links \
  -H "Content-Type: application/json" \
  -d '{}'
# → {"error":"Bad Request","message":"targetUrl must be a valid URL"}

# Invalid slug format → 400
curl -X POST http://localhost:8000/api/v1/links \
  -H "Content-Type: application/json" \
  -d '{"targetUrl": "https://example.com", "slug": "ab"}'
# → {"error":"Bad Request","message":"slug must be 3-30 alphanumeric characters, hyphens, or underscores"}

# Duplicate slug → 409
curl -X POST http://localhost:8000/api/v1/links \
  -H "Content-Type: application/json" \
  -d '{"targetUrl": "https://example.com", "slug": "abc"}'
# → {"error":"Conflict","message":"A link with this slug already exists"}

# Non-existent slug → 404
curl http://localhost:8000/doesnotexist
# → {"error":"Not Found","message":"Link not found"}

# Non-existent link stats → 404
curl http://localhost:8000/api/v1/links/00000000-0000-0000-0000-000000000000/stats
# → {"error":"Not Found","message":"Link not found"}
```

The frontend also shows inline error messages on the Create Link form for invalid URLs, bad slugs, and duplicate conflicts.

### Delete a Link

```bash
curl -X DELETE http://localhost:8000/api/v1/links/<link-id>
# → 204 No Content
```

---

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                     CLIENT (Browser :5173)                       │
└─────────────────────────────────────────────────────────────────┘
                              │
              ┌───────────────┼───────────────┐
              │               │               │
              ▼               ▼               ▼
   ┌─────────────────┐ ┌───────────┐ ┌─────────────────┐
   │  React UI        │ │ GET /:slug│ │  Dashboard UI    │
   │  Create/manage   │ │ 302 redir │ │  Charts/tables   │
   │  short links     │ │ + record  │ │  analytics       │
   └────────┬────────┘ └─────┬─────┘ └────────┬────────┘
            │                │                 │
            │  /api/v1/…     │  click event    │  /api/v1/…/stats
            ▼                ▼                 ▼
   ┌─────────────────────────────────────────────────────────────┐
   │              Fastify (Node.js, TypeScript) :8000             │
   │  POST/GET/DELETE /api/v1/links  │  GET /:slug               │
   │  GET /api/v1/links/:id/stats    │  GET …/stats/daily        │
   └──────────────────────┬──────────────────────────────────────┘
                          │  pg Pool (raw SQL)
                          ▼
   ┌─────────────────────────────────────────────────────────────┐
   │                  PostgreSQL 15 (Docker :5432)                │
   │  ┌──────────┐    ┌──────────────┐                           │
   │  │ links    │───▶│ clicks       │                           │
   │  │ id, slug │    │ link_id, ts  │                           │
   │  │ url      │    │ user_agent   │                           │
   │  └──────────┘    └──────────────┘                           │
   └─────────────────────────────────────────────────────────────┘
```

### API Endpoints

| Method | Route | Description |
|--------|-------|-------------|
| `GET` | `/api/v1/links` | List all links |
| `POST` | `/api/v1/links` | Create a short link |
| `DELETE` | `/api/v1/links/:id` | Delete a link |
| `GET` | `/:slug` | Redirect → target URL (records click) |
| `GET` | `/api/v1/links/:id/stats` | Total click count |
| `GET` | `/api/v1/links/:id/stats/daily` | Daily clicks (last 30 days) |

---

## File Tree

```
URLshortener/
├── backend/
│   ├── src/
│   │   ├── server.ts              # Fastify app, pg Pool, CORS, buildApp()
│   │   ├── validation.ts          # Zod schemas + preValidation hook
│   │   ├── routes/
│   │   │   ├── index.ts           # Route registration
│   │   │   ├── links.ts           # CRUD + redirect routes
│   │   │   └── analytics.ts       # Stats + daily aggregation routes
│   │   ├── db/
│   │   │   ├── migrations/
│   │   │   │   ├── 001_init.sql   # links + clicks tables
│   │   │   │   └── 002_analytics_functions.sql
│   │   │   ├── seed.sql           # 3 sample links (abc, def, ghi)
│   │   │   └── migrate.ts         # Manual migration runner
│   │   ├── tests/
│   │   │   └── links.test.ts      # 4 Jest + Supertest tests
│   │   └── types/
│   │       └── fastify.d.ts       # pg Pool type augmentation
│   ├── .env                       # Local DB connection string
│   ├── jest.config.ts
│   ├── tsconfig.json
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── main.tsx               # React entry, BrowserRouter
│   │   ├── App.tsx                # Routes, nav bar, ErrorBoundary
│   │   ├── api.ts                 # Typed API client (fetch-based)
│   │   ├── index.css              # Dark-mode design system
│   │   ├── vite-env.d.ts          # Vite type reference
│   │   └── pages/
│   │       ├── Dashboard.tsx      # Link list + bar charts
│   │       └── LinkForm.tsx       # Create link form
│   ├── index.html
│   ├── vite.config.ts             # Dev proxy: /api → :8000
│   ├── tsconfig.json
│   └── package.json
├── docker-compose.yml             # Postgres 15 with auto-migrations
├── .env.example
├── .gitignore
└──  README.md
```

---

## Design Decisions & Trade-offs

1. **Direct Postgres (pg) over Supabase JS client** — The initial design used `@supabase/supabase-js` which requires PostgREST + Kong + Auth + Storage services running. Switching to a direct `pg` Pool connection eliminates that overhead, simplifies the Docker setup to a single Postgres container, and gives full SQL control for analytics aggregations.

2. **Fastify + TypeScript** — Fastify's plugin system and schema-first design keep routes modular and testable. TypeScript catches errors at compile time. The `buildApp()` factory pattern lets tests spin up isolated app instances without starting a real server.

3. **Fire-and-forget click recording** — The redirect handler inserts the click row asynchronously (not awaited) so the 302 response isn't delayed by the database insert. This trades strict consistency (a click could theoretically be lost if Postgres is down) for faster redirect latency — acceptable for analytics that don't require transactional guarantees.

4. **SQL aggregation over application-level counting** — Daily stats use `GROUP BY DATE_TRUNC` directly in Postgres rather than fetching all click rows and grouping in Node.js. This scales well with large click volumes since the database handles the aggregation work.

5. **Vite dev proxy** — The frontend proxies `/api` requests to the backend in development, avoiding CORS complexity during local dev while still having `@fastify/cors` enabled for production or direct API access.

---

## How to Run Tests

```bash
# Make sure Postgres is running
docker compose up -d

# Run the test suite (4 tests)
cd backend
npm test
```

The tests cover:
- **POST /api/v1/links** → creates a link, returns 201 with slug
- **GET /nonexistent** → returns 404 with error message
- **GET /:slug** → redirects (302) and creates a click row
- **GET /api/v1/links/:id/stats/daily** → returns correct daily aggregation

Tests use Supertest to make HTTP requests against a real Fastify instance backed by the Docker Postgres database. Test data is cleaned up in `afterAll`.

---

## LLM Prompts

The following prompts were used during development of this project (conversation with AI assistant):
Idea was to create the architecture first, then and moving down the stack in logical order to maintain control over high level decisions, leverage the LLM for repetitive scaffolding, validate each layer before the next one is added, keeping feedback loop short, and to produce a coherent, production-ready codebase. This also improves the context in which model has to work.

```
Prompt 1 – Architecture (no code):
*I wanted a high‑level view that I could review and tweak before committing to any code. The LLM’s job is to visualise the architecture, not to dictate it.*

Design a minimal URL-shortener MVP with:
- Backend: Node.js, TypeScript, Fastify, Supabase (Postgres) via Docker.
- Frontend: React, Vite, TypeScript, Tailwind (optional).
- Analytics: store click timestamp + user-agent, expose total and daily counts.

Provide:
1. An ASCII diagram of the components and data flow.
2. A concise file-tree (max 2-depth) showing where each concern lives.
3. A short paragraph (≤ 3 sentences) justifying the language/framework choices.

Do NOT write any code yet.


Prompt 2 – Docker compose:
**

Write a `docker-compose.yml` that starts a local Supabase instance (Postgres, Auth, Storage) on
port 5432. Expose the API on `http://localhost:8000`. Include a health-check command. Keep the
file under 30 lines.


Prompt 3 – DB migration & seed:
Create a SQL migration `001_init.sql` that defines the `links` and `clicks` tables (see spec).
Also add a `seed.sql` that inserts 3 sample links (`abc`, `def`, `ghi`). Output each file in
its own fenced block.


Prompt 4 – Backend entry point:
Write `src/server.ts` (Fastify, TypeScript) that loads env vars (`dotenv`), registers routes
from `src/routes/*`, connects to Supabase via `@supabase/supabase-js` using env vars, and starts
listening on port 8000. Do not include route implementations yet.


Prompt 5 – Links routes:
Create `src/routes/links.ts` exporting a Fastify plugin that registers:
- POST /api/v1/links → creates a link (accepts `{ targetUrl, slug? }`), returns
  `{ id, slug, targetUrl }`.
- GET /:slug → looks up the slug, records a click (user-agent header), and redirects (302) to
  `targetUrl`.

Assume validation helpers exist in `src/validation.ts`. Only include route definitions and
minimal error handling.


Prompt 6 – Analytics routes:
Write `src/routes/analytics.ts` exporting a Fastify plugin that registers:
- GET /api/v1/links/:id/stats → `{ totalClicks }`.
- GET /api/v1/links/:id/stats/daily → `[{ date: string, clicks: number }]` for the last
  30 days.

Use SQL aggregation (`COUNT`, `GROUP BY DATE_TRUNC('day', clicked_at)`). No UI code.


Prompt 7 – Validation (Zod):
Provide `src/validation.ts` with Zod schemas:
- `createLinkSchema` for the POST body (`targetUrl: string().url()`,
  `slug?: string().regex(/^[a-zA-Z0-9_-]{3,30}$/)`).
Export a Fastify `preValidation` hook that parses `request.body` with the schema and throws a
400 on error.


Prompt 8 – Tests (Jest + Supertest):
Add Jest tests in `src/tests/links.test.ts` that:
1. POST a new link → 201 and slug returned.
2. GET /nonexistent → 404.
3. GET /:slug redirects (302) and creates a click row.
4. GET /api/v1/links/:id/stats/daily returns correct aggregation for a seeded link.

Only output the test file; assume the rest of the code exists.


Prompt 9 – Frontend entry (Vite):
Write `src/main.tsx` and `src/App.tsx` for a React app that:
- Uses React Router v6.
- Has routes `/` (Dashboard) and `/create` (LinkForm).
- Wraps the app in a simple `ErrorBoundary` that shows API errors.

Do not add UI components yet.


Prompt 10 – Dashboard page:
Create `src/pages/Dashboard.tsx` that:
- Calls `listLinks()` (from `src/api.ts`) to fetch all links.
- Shows slug, target URL, total clicks, and a tiny bar chart of daily clicks (use `recharts`
  or plain SVG).
- Handles loading, empty, and error states.

Only output the component code; assume an `api.ts` helper exists.


Prompt 11 – API wrapper:
Write `src/api.ts` that exports async functions:
- `createLink(payload)`, `listLinks()`, `getLinkStats(id)`, `getLinkDailyStats(id)`.
All functions should use a base URL of `http://localhost:8000/api/v1` and throw a typed error
on non-2xx responses.

Prompt 12 – README:
Generate a concise README.md that includes:
- Project title & one-sentence description.
- Quick-start commands on how to run even for a dummy.
- How to use section.
- Architecture diagram.
- File-tree.
- "How to run tests" section.
- A markdown code block titled LLM Prompts that lists every prompt used.
```

---

## Next Steps

If given more time, these improvements would be next:

- **Authentication & per-user links** — Add user accounts (e.g., Supabase Auth or JWT-based) so each user manages their own links. Currently all links are global.
- **Rate limiting** — Protect the POST endpoint from abuse (e.g., `@fastify/rate-limit` with a per-IP window). The redirect endpoint could also be rate-limited to prevent click-fraud.
- **CDN / edge caching for redirects** — Deploy redirect logic at the edge (Cloudflare Workers, Vercel Edge Functions) to minimize redirect latency globally.
- **Link expiration & custom metadata** — Support optional `expiresAt` timestamps and metadata fields (tags, campaign names) for better link management.
- **Advanced analytics** — Track referrer, geo-location (via IP), device type; add date-range filtering, CSV export, and real-time click streaming via WebSockets.
- **Slug collision handling** — If an auto-generated slug collides, retry with a new one (currently returns a 409 — extremely unlikely with nanoid but worth handling).
- **UI enhancements** — Add link editing, copy-to-clipboard for short URLs, search/filter on the dashboard, pagination for large link lists, and a confirmation dialog for deletes.
