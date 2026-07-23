# ZeroWaste Network — Real-Time Surplus Food Rescue

A working, end-to-end surplus-food redistribution platform for Varanasi:
donors post surplus food, NGOs see it appear live on a map/list and claim it
before it expires, all backed by a real database and a real-time layer.

This repo was rebuilt from a half-finished handoff — a mock backend with no
database and no frontend at all, plus a README/docker-compose describing a
much larger system (Postgres+PostGIS, a Python AI microservice) that was
never actually written. See **"What changed from the original handoff"**
below for the full list of fixes.

---

## What's actually in this repo

| Layer | Tech | Where |
|---|---|---|
| **Frontend** | React 18 + Vite + Tailwind + Socket.io client + Leaflet | `src/` |
| **Backend API** | Node + Express + Socket.io + SQLite (better-sqlite3) | `server/server.js`, `server/db/` |
| **AI service** | Node/Express **stub** matching the original README's FastAPI contract | `server/ai-service/` |

Three independent processes, run together with one command.

---

## Quick Start

### 1. Install dependencies
```bash
npm install
```

### 2. Run everything at once
```bash
npm run dev:all
```
This starts the frontend (Vite), the backend API, and the AI service stub
together, with colored, labeled logs.

- **Frontend:** https://zero-waste-management-lime.vercel.app/
- **Backend API:** https://zerowaste-mainbackend.onrender.com
- **AI service stub:** https://zerowaste-backend-a2i7.onrender.com

The SQLite database file is created automatically on first run at
`server/db/zerowaste.db`, pre-seeded with demo accounts and listings — there
is nothing else to configure.

### Or run each piece separately
```bash
npm run dev          # frontend only
npm run server       # backend API only
npm run ai-service   # AI service stub only
```

---

## Demo accounts

All seeded with the password `password123`:

| Email | Role |
|---|---|
| `donor@zerowaste.org` | DONOR (Taj Ganges Hotel) |
| `ngo@zerowaste.org` | NGO (Varanasi Rescue Volunteers) |
| `admin@zerowaste.org` | ADMIN |

Or register your own donor/NGO account from the **Register** page.

---

## How the pieces talk to each other

```
React app (Vite, :5173)
   │  REST (axios + JWT)         │ Socket.io (live updates)
   ▼                              ▼
Backend API (Express, :5000) ──────────────┐
   │  writes to SQLite                     │
   │  POST /internal/notify-donor          │
   ▼                                        │
AI service stub (:8000) ◄──────────────────┘
   │  /webhook/whatsapp   (shape only, no-op)
   │  /vision/spoilage-check (mock classifier)
   │  /nlp/parse-donation  (naive keyword parser)
```

- A **donor** posts a listing → saved to SQLite → broadcast over Socket.io
  as `NEW_DONATION` → every connected browser sees it appear instantly.
- An **NGO** clicks **Claim** → an atomic conditional `UPDATE` flips the
  status only if it's still `AVAILABLE` (this is what makes double-claims
  structurally impossible — see below) → broadcast as `DONATION_CLAIMED` →
  the backend also pings the AI service's `/internal/notify-donor` (this is
  where a real WhatsApp confirmation to the donor would fire, once
  configured).
- A background simulator drops a new mock listing every 45s **while at
  least one browser is connected**, so the live feed always has something
  to demonstrate.

---

## What changed from the original handoff

The repo I received had two problems: a mock backend with real bugs, and a
much larger documented architecture (Postgres+PostGIS, a Python AI service)
that existed only as a README and a `docker-compose.yml` — none of the
actual backend/, ai-service/, or frontend source files existed.

**Bugs fixed in the backend:**
- **No persistence at all.** The original `server.js` kept everything in a
  plain in-memory array — every restart wiped all data. Replaced with a real
  SQLite database (`better-sqlite3`), auto-created and seeded on first run.
- **Real race condition on claims.** The original did `find()` then mutate
  in two separate steps, leaving a real gap where two simultaneous claims
  could both "succeed" against stale data. Fixed with a single atomic
  `UPDATE ... WHERE status = 'AVAILABLE'` — the database itself guarantees
  only one claim can ever win.
- **The race-condition demo item broke itself permanently.** Claiming
  `don-race-test` once made it unusable forever. It now auto-resets after
  10 seconds so the 409-conflict demo is repeatable.
- **No authentication enforced anywhere**, despite the API issuing JWT-like
  tokens. Anyone could claim donations as anyone. Added real JWT signing
  (`jsonwebtoken`) + bcrypt password hashing, with middleware that actually
  checks the token and role on every write endpoint.
- **CORS hardcoded to port 5173 only** — breaks the moment Vite picks a
  different port (which it does automatically if 5173 is busy). Now accepts
  any localhost/127.0.0.1 origin.
- **No `/health` endpoint**, despite the README documenting one. Added.
- **Unbounded background simulator.** It ran every 45 seconds forever, even
  with zero connected clients, slowly growing the in-memory store with no
  cap. Now gated on `io.engine.clientsCount` and capped at 12 active
  simulated listings.

**What was missing entirely and has been built from scratch:**
- **The entire React frontend.** `index.html` pointed at `/src/main.jsx`,
  which didn't exist — there was no frontend in the handoff at all. Built:
  routing, auth (login/register/JWT session), a live Socket.io layer, a
  donations list + map view (Leaflet/OpenStreetMap, see note below), a
  donor "post a listing" flow, an NGO claim flow with real-time conflict
  handling, and an admin stats dashboard.
- **The AI/WhatsApp "Smart Brain" service.** The README describes a Python
  FastAPI + LangChain + PyTorch microservice with WhatsApp webhook
  ingestion and a spoilage-detection vision model — none of those files
  existed. Built a **stub** matching the exact same API contract
  (`/internal/notify-donor`, `/webhook/whatsapp`, `/vision/spoilage-check`,
  `/nlp/parse-donation`) in Node so it runs with zero extra setup. It
  returns clearly-labeled mock responses, so it's a drop-in point: replace
  the function bodies with real LangChain/vision-model calls once you have
  WhatsApp Business API + OpenAI/Gemini credentials, and nothing on the
  frontend or backend needs to change.

**Deliberately deferred (needs your credentials, not more code):**
- **Mapbox.** The uploaded `.env` had a placeholder token. The map now uses
  Leaflet + OpenStreetMap tiles, which need no API key at all and work out
  of the box. Swap in Mapbox later if you want its styling/routing — it's
  one component (`src/components/DonationMap.jsx`).
- **WhatsApp Business API + a real LLM.** Needs real tokens from Meta and
  OpenAI/Google. The integration points are real and tested; the credentials
  are not something I can generate for you. Fill in `server/.env` when ready.
- **Postgres/PostGIS via Docker.** SQLite was used instead so the whole
  project runs with `npm install && npm run dev:all` and no Docker, no
  database server, and no credentials to configure. If you outgrow SQLite,
  the swap is contained to `server/db/index.js` and the `db.prepare(...)`
  calls in `server.js`.

---

## API Reference (backend, :5000)

All responses use `{ success: true, data: ... }` or `{ success: false, error: "..." }`.

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/health` | — | Health check |
| POST | `/api/auth/login` | — | Log in, returns `{ user, token }` |
| POST | `/api/auth/register` | — | Register as DONOR or NGO |
| GET | `/api/auth/me` | Bearer | Current user from token |
| GET | `/api/donations` | — | List donations (`?status=AVAILABLE\|CLAIMED\|COMPLETED\|ALL`) |
| GET | `/api/donations/:id` | — | Get one listing |
| POST | `/api/donations` | DONOR/ADMIN | Create a listing — broadcasts `NEW_DONATION` |
| POST | `/api/donations/:id/claim` | NGO/ADMIN | Atomically claim — broadcasts `DONATION_CLAIMED` |
| PATCH | `/api/donations/:id/complete` | NGO/ADMIN | Mark picked up |
| DELETE | `/api/donations/:id` | DONOR/ADMIN | Remove a listing |
| POST | `/internal/donations` | `x-internal-key` header | AI service → backend relay (WhatsApp donations) |
| GET | `/api/route` | — | Simple two-point route geometry |
| GET | `/api/admin/stats` | ADMIN | Network stats |

### Socket.io events (server → client)
| Event | Payload |
|---|---|
| `NEW_DONATION` | `{ donation }` |
| `DONATION_CLAIMED` | `{ donationId, claimedByName }` |
| `DONATION_RESET` | `{ donationId }` (race-test demo auto-reset) |
| `DONATION_STATUS_UPDATE` | `{ donation }` |
| `DONATION_EXPIRED` | `{ donationId }` |

---

## AI service stub (:8000)

| Method | Path | Status |
|---|---|---|
| GET | `/health` | Real — reports whether WhatsApp/LLM keys are configured |
| POST | `/internal/notify-donor` | Real (logs); sends nothing until `WHATSAPP_ACCESS_TOKEN` is set |
| GET/POST | `/webhook/whatsapp` | Stub — verifies handshake, doesn't process messages yet |
| POST | `/vision/spoilage-check` | Stub — deterministic mock classification |
| POST | `/nlp/parse-donation` | Stub — naive keyword parser standing in for an LLM chain |

To go live: add real values to `server/.env` (`WHATSAPP_ACCESS_TOKEN`,
`WHATSAPP_PHONE_NUMBER_ID`, `OPENAI_API_KEY` or `GOOGLE_API_KEY`), then
replace the stub bodies in `server/ai-service/index.js`.

---

## Environment variables

**Root `.env`** (frontend, read by Vite):
```
VITE_API_BASE_URL=http://localhost:5000
VITE_AI_SERVICE_URL=http://localhost:8000
```

**`server/.env`** (backend + AI service):
```
PORT=5000
JWT_SECRET=change_this_to_a_long_random_secret_string
AI_SERVICE_URL=http://localhost:8000
INTERNAL_API_KEY=change_this_internal_key

AI_SERVICE_PORT=8000
WHATSAPP_VERIFY_TOKEN=zerowaste_dev_token
WHATSAPP_ACCESS_TOKEN=        # blank = AI service stays in stub mode
OPENAI_API_KEY=               # blank = AI service stays in stub mode
```

Both `.env` files are git-ignored. Change `JWT_SECRET` and
`INTERNAL_API_KEY` before deploying anywhere real.

---

## Resetting demo data

Delete the SQLite file and restart — it re-seeds automatically:
```bash
rm server/db/zerowaste.db server/db/zerowaste.db-*
npm run server
```
