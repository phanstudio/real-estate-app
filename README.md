# Roster - Employee Management App

A personnel directory, region overview, internal community board, and team
chat, built as a dark, glass-panelled control console rather than a stack of
SaaS cards.

## Stack

- **Frontend:** React + TypeScript + Vite + Tailwind CSS, `react-router-dom`,
  `lucide-react` icons, `date-fns`-free friendly date formatting.
- **Backend:** FastAPI + SQLModel over SQLite, with a WebSocket endpoint for
  live chat.

## Design system

- **Feel:** rigid, low-motion, high-signal - a graphite console, not a
  dashboard template.
- **Type:** Space Grotesk for headings, Inter for body copy, JetBrains Mono
  for data (timestamps, region codes, stack tags). No cursive/script fonts
  anywhere.
- **Color:** near-black graphite base (`#0A0C0F`) with hairline borders, a
  single signal-amber accent (`#E3A23D`) for interactive/active states, and a
  muted green/amber/gray status vocabulary for employee status.
- **Icons:** `lucide-react` throughout - no emoji.
- **Surfaces:** glassmorphism (`backdrop-blur` + translucent white + hairline
  border) for panels; page headers are plain text + a rule, never a card.

## Project layout

```
project/
├── backend/
│   ├── app/
│   │   ├── main.py            FastAPI app, CORS, startup seeding
│   │   ├── database.py        SQLite engine/session
│   │   ├── models.py          SQLModel tables + request schemas
│   │   ├── seed.py            Sample employees, regions, projects, chat
│   │   ├── ws_manager.py      Per-channel WebSocket broadcast manager
│   │   └── routers/
│   │       ├── employees.py
│   │       ├── regions.py
│   │       ├── community.py
│   │       └── chat.py        REST history + POST + WS live chat
│   └── requirements.txt
└── frontend/
    └── src/
        ├── pages/              Home (Personnel), Community, Chat, Regions
        ├── components/         Sidebar, GlassPanel, StatusPill, Avatar, …
        └── lib/
            ├── api.ts          fetch client
            ├── hooks.ts        data hooks with offline fallback to mock data
            ├── permissions.ts  role → permission matrix (RBAC)
            └── session.ts      placeholder for the signed-in user
```

## Running it

### Backend

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

The API is now at `http://localhost:8000`. SQLite seeds itself on first run
(`roster.db`), so there's nothing else to set up. Interactive docs are at
`http://localhost:8000/docs`.

### Frontend

```bash
cd frontend
npm install
cp .env.example .env    # points VITE_API_URL at the backend, edit if needed
npm run dev
```

Open `http://localhost:5173`. If the backend isn't running, every page falls
back to realistic sample data automatically (you'll see "sample data" next to
the page title instead of "live") - the UI is fully browsable either way.

## Features implemented

- **Personnel (home)** - searchable, filterable roster: name, role, current
  assignment, deployment region, stack tags, live status, friendly join date
  and computed tenure, plus a headcount/deployment/region stats strip.
- **Community** - project cards with cover image, tags, contributors, and an
  external link; role-gated "New project" form that posts to the backend.
- **Chat** - channel list (general + one per region), live via WebSocket with
  automatic reconnect-per-channel, friendly timestamps, falls back to local
  echo if the socket can't connect.
- **Regions** - one tile per region with country, region code, live local
  time (computed from IANA timezone, ticks every 30s), headcount, and the
  team roster as avatars.
- **Role-based permissions** (`lib/permissions.ts`) - a `Role → Permission[]`
  matrix (`super_admin`, `admin`, `manager`, `employee`) with
  `hasPermission` / `hasAnyPermission` / `hasAllPermissions` helpers and
  per-role default landing routes, ready to wire into real auth. Currently
  gates the community "New project" action as a working example.
- **Offline-friendly data layer** - every page fetches from the API and
  transparently falls back to bundled sample data if the backend is
  unreachable, so the frontend is always demoable standalone.

## Suggested next steps

- Wire `lib/session.ts` up to real auth (JWT/session cookie) and use
  `permissions.ts` to gate personnel/region create-edit-delete actions in the
  UI and to enforce the same checks server-side in FastAPI dependencies.
- Add an employee detail page (assignment history, past deployments,
  documents) and an "Add employee" flow for `personnel.create`.
- Add presence (who's online) to chat using the existing WebSocket manager.
- Pagination or virtualization on the personnel table once headcount grows
  well beyond the seed data.
