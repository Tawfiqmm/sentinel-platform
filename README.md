# Sentinel — Live Geopolitical Intelligence Platform

Sentinel is a real-time geopolitical intelligence platform built for analysts, defence researchers, and institutional clients. It aggregates live news, social signals, conflict map data, and market prices into a single operational interface, with an AI-powered analysis layer (STRATEGOS) that maintains probabilistic scenario assessments across active conflict corridors.

---

## Features

- **Headlines** — RSS-aggregated news across World, Middle East, Ukraine, and Business topics with credibility tiering (Tier 1: Reuters/AP/Bloomberg, Tier 2: FT/Guardian/Al Jazeera) and analyst flagging
- **Live Video** — Multi-channel YouTube live stream viewer with configurable grid layout (up to 9 simultaneous streams)
- **Social Signals** — Three-column X (Twitter) feed with stance badges (Pro-Narrative, Neutral, Institutional, Official), independent column scrolling, and per-tweet flagging
- **Analytics / STRATEGOS** — Three active conflict corridors (Russia-Ukraine, China-Taiwan, US-Iran) with probabilistic scenario trees, tripwire cards, market implication rows, and analyst action items
- **Intel Chat** — AI chat interface wired to the STRATEGOS pipeline; each message is answered in the context of the active corridor's scenario data
- **Calibration Tracking** — When an analysis closes, the predicted probability and actual outcome are recorded to build a verifiable track record
- **Conflict Map** — Google Maps integration showing geolocated ACLED conflict events (Strike/Explosion, Armed Clash, Civilian Attack, Protest)
- **Status Bar** — Live market prices (S&P 500, Gold, Crude Oil, Bitcoin, EUR/USD, Nasdaq 100) refreshing every 60 seconds with per-instrument retry on null prices

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend framework | React 19 |
| Styling | Tailwind CSS 4 |
| Component library | shadcn/ui |
| API layer | tRPC 11 (end-to-end typed, no REST) |
| Backend runtime | Node.js + Express 4 |
| Database | MySQL / TiDB (via Drizzle ORM) |
| Auth | Manus OAuth (JWT session cookies) |
| File storage | S3-compatible object storage |
| Maps | Google Maps JavaScript API (proxied) |
| LLM | Manus built-in Forge API (OpenAI-compatible) |
| Build tool | Vite |
| Type checking | TypeScript (strict) |
| Testing | Vitest |
| Serialisation | SuperJSON (Dates stay Dates through tRPC) |
| Fonts | JetBrains Mono (data/numbers), Syne (labels) |

---

## Folder Structure

```
sentinel-platform/
├── client/                     # React frontend
│   ├── index.html              # HTML entry point (Google Fonts CDN links here)
│   ├── public/                 # Static config files only (favicon, robots.txt)
│   └── src/
│       ├── components/         # Reusable UI components
│       │   ├── ui/             # shadcn/ui primitives (Button, Card, Dialog, etc.)
│       │   ├── AIChatBox.tsx   # Full-featured streaming chat interface
│       │   ├── DashboardLayout.tsx  # Sidebar dashboard layout with auth
│       │   ├── Map.tsx         # Google Maps integration component
│       │   └── XTimelineCard.tsx    # X account column card
│       ├── contexts/           # React contexts (AuthContext, etc.)
│       ├── hooks/              # Custom React hooks
│       ├── lib/
│       │   └── trpc.ts         # tRPC client binding
│       ├── pages/
│       │   └── Home.tsx        # Main Sentinel interface (all tabs)
│       ├── App.tsx             # Routes and layout shell
│       ├── index.css           # Global styles and Tailwind theme tokens
│       └── main.tsx            # React root with providers
├── drizzle/                    # Database schema and migrations
│   ├── schema.ts               # All table definitions (source of truth)
│   └── *.sql                   # Generated migration files
├── server/                     # Express + tRPC backend
│   ├── _core/                  # Framework plumbing (do not edit)
│   │   ├── context.ts          # tRPC request context (injects ctx.user)
│   │   ├── env.ts              # Validated environment variable access
│   │   ├── imageGeneration.ts  # Image generation helper
│   │   ├── llm.ts              # LLM invocation helper (invokeLLM)
│   │   ├── map.ts              # Google Maps backend proxy helper
│   │   ├── notification.ts     # Owner notification helper
│   │   ├── oauth.ts            # Manus OAuth flow handler
│   │   └── voiceTranscription.ts  # Whisper transcription helper
│   ├── db.ts                   # All database query helpers
│   ├── routers.ts              # All tRPC procedures (main router file)
│   ├── storage.ts              # S3 file storage helpers
│   ├── auth.logout.test.ts     # Reference Vitest test
│   ├── channels.test.ts        # Channel procedures tests
│   ├── intelligence.test.ts    # STRATEGOS intelligence procedures tests
│   └── index.ts                # Express server entry point
├── shared/                     # Shared constants and types (client + server)
├── storage/                    # S3 helper exports
├── .env.example                # Environment variable template (this file)
├── drizzle.config.ts           # Drizzle Kit configuration
├── package.json                # Dependencies and scripts
├── tsconfig.json               # TypeScript configuration
└── vite.config.ts              # Vite build configuration
```

---

## Getting Started

### Prerequisites

- Node.js 22+
- pnpm 9+
- A MySQL or TiDB database
- A Manus developer account (for OAuth and built-in APIs)

### Installation

```bash
# Clone the repository
git clone https://github.com/Tawfiqmm/sentinel-platform.git
cd sentinel-platform

# Install dependencies
pnpm install

# Copy the environment template
cp .env.example .env
# Edit .env and fill in all required values (see Environment Variables section below)

# Apply database migrations
pnpm drizzle-kit generate
# Then apply the generated SQL files to your database

# Start the development server
pnpm dev
```

The application will be available at `http://localhost:3000`.

### Running Tests

```bash
pnpm test
```

### Building for Production

```bash
pnpm build
pnpm start
```

---

## Environment Variables

Every variable listed below must be set in your `.env` file. See `.env.example` for the full template.

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | Yes | MySQL/TiDB connection string |
| `JWT_SECRET` | Yes | Secret for signing session cookies (min 32 chars) |
| `VITE_APP_ID` | Yes | Manus OAuth application ID |
| `OAUTH_SERVER_URL` | Yes | Manus OAuth backend base URL |
| `VITE_OAUTH_PORTAL_URL` | Yes | Manus login portal URL (frontend redirect) |
| `OWNER_OPEN_ID` | Yes | Manus OpenID of the project owner |
| `OWNER_NAME` | Yes | Display name of the project owner |
| `BUILT_IN_FORGE_API_URL` | Yes | Manus built-in API base URL (server-side) |
| `BUILT_IN_FORGE_API_KEY` | Yes | Bearer token for Manus built-in APIs (server-side) |
| `VITE_FRONTEND_FORGE_API_URL` | Yes | Manus built-in API base URL (frontend) |
| `VITE_FRONTEND_FORGE_API_KEY` | Yes | Bearer token for Manus built-in APIs (frontend) |
| `VITE_ANALYTICS_ENDPOINT` | No | Analytics service endpoint URL |
| `VITE_ANALYTICS_WEBSITE_ID` | No | Analytics website identifier |
| `VITE_APP_TITLE` | No | Browser tab title (default: Sentinel) |
| `VITE_APP_LOGO` | No | CDN URL for the app logo |
| `ACLED_API_KEY` | Yes | ACLED conflict data API key (register at acleddata.com) |
| `ACLED_EMAIL` | Yes | Email address registered with ACLED |
| `X_API_KEY` | Yes | X (Twitter) API key |
| `X_API_SECRET` | Yes | X (Twitter) API secret |
| `X_BEARER_TOKEN` | Yes | X (Twitter) bearer token |
| `X_EMAIL` | Yes | X account email (for authenticated requests) |
| `X_USERNAME` | Yes | X account username |
| `X_PASSWORD` | Yes | X account password |

---

## Architecture Notes

**tRPC end-to-end types.** All API procedures are defined in `server/routers.ts` and consumed on the frontend via `trpc.*.useQuery()` / `trpc.*.useMutation()`. There are no manually maintained REST routes, Axios wrappers, or shared contract files. TypeScript types flow from the database schema through the procedure to the React component automatically.

**Database schema as source of truth.** All table definitions live in `drizzle/schema.ts`. To add a column: edit the schema, run `pnpm drizzle-kit generate` to produce a migration SQL file, then apply it to the database. Never alter the database directly without updating the schema.

**STRATEGOS analysis payload.** Each active analysis is stored as a JSON payload in the `strategos_analyses` table. The payload structure is:

```json
{
  "scenarios": [
    {
      "id": "A",
      "name": "Scenario Name",
      "probability": 45,
      "range": "38-52%",
      "description": "...",
      "market_implication": [
        { "asset": "European energy", "direction": "up", "target": "stabilises" }
      ]
    }
  ],
  "tripwires": [
    { "id": "TW1", "label": "Event label", "severity": "CRITICAL", "condition": "...", "triggered": false }
  ],
  "signals": [...],
  "market_movements": [...],
  "analyst_actions": [...]
}
```

**Authentication.** Manus OAuth handles login. The frontend calls `getLoginUrl()` from `client/src/const.ts` to redirect users to the Manus login portal. After OAuth completes, a signed JWT session cookie is set. Protected tRPC procedures access the current user via `ctx.user`. Role-based access control uses `ctx.user.role` (`"admin"` or `"user"`).

---

## License

Proprietary. All rights reserved.
