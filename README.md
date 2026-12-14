# Nexus FieldForce

## Field‑Sales Management System

[![TypeScript](https://img.shields.io/badge/TypeScript-Enabled-blue.svg)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-18.2.0-blue.svg)](https://reactjs.org/)
[![React Native](https://img.shields.io/badge/Expo-51-orange.svg)](https://expo.dev/)
[![Node.js](https://img.shields.io/badge/Node.js-20-green.svg)](https://nodejs.org/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-blue.svg)](https://www.mongodb.com/atlas/)
[![TailwindCSS](https://img.shields.io/badge/TailwindCSS-3.3.3-green.svg)](https://tailwindcss.com/)

---

## What is Nexus FieldForce?

Nexus FieldForce is a full‑stack field-sales management system that connects managers, field agents, and distributors through a React web dashboard, a React Native mobile app, and a Node.js + MongoDB backend. It solves the core problems of:

- **Geofence‑enforced check‑ins**: Agents can only check in when within 100 m of a shop, with server‑side validation and mock‑location blocking.
- **Real‑time agent tracking**: Live map with Socket.IO, heat‑maps of order density, and agent status indicators.
- **Offline‑first workflow**: All actions queue locally when connectivity is lost and auto‑sync when restored.
- **Unified order lifecycle**: From shop selection → item addition → server‑calculated total → Excel export → visit reports.
- **Distributor‑scoped data**: Each distributor sees only its agents and shops; managers see across distributors.

The system is built as a monorepo with **pnpm**, **turborepo**, and shared **ui‑tokens** so the “Cosmic Nebula” color scheme (violet‑to‑cyan gradient) is consistent across web, mobile, and the shared design system.

---

## Key Features

### Manager Web Dashboard

- **KPI cards**: Active agents, visits (done/planned), orders today, total revenue, pending visits, geofence rejects, completion %, reports submitted
- **Live‑agents map**: Socket.IO‑driven real‑time locations with heat‑map gradient (violet → pink → amber)
- **Routes management**: Create routes by assigning shops to agents for a specific date; view existing routes with stop status
- **Shops catalogue**: Add shops with GeoJSON locations (2dsphere index); view nearby shops
- **Orders & reports**: Table of all orders, export to Excel, PDF visit‑report generation, Drawer with item breakdown
- **Settings**: Profile, system‑health dots (API/DB/auth), notification toggles (email/SMS alerts)
- **Status badges**: Colored pills for order/visit status (placed = violet, confirmed = cyan, cancelled = rose, pending = amber)
- **Command Palette** (Ctrl+K): Quick navigation to any page

### Agent Mobile App

- **Home screen**: Route progress ring (violet → cyan gradient), “Nearest” badge, check‑in button with `gradientPrimary`
- **Route screen**: Today’s route on OpenStreetMap, 100 m geofence with mock‑location blocking, selfie capture and upload, voice‑to‑text notes
- **Check‑in**: GPS‑based, server‑validated; queues offline for later sync
- **Order creation**: Add items, estimate total (server‑calculated), place order → emits `order:placed` event
- **Visit reports**: Quick report with chips (emotions, stock, competitor) + emojis + free‑text; full report at `/report/[visitId]`
- **Bottom tab bar**: Active tab = primary violet; inactive = muted
- **Progress ring**: `gradientPrimary` (violet → cyan); “Nearest” badge = accent cyan

### Distributor View

- Read‑only dashboard overview of agents and shops within the distributor
- Agent list with profile stats (check‑ins, orders, revenue)
- Agent creation modal
- Scope: Only sees data belonging to its own distributor

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend Web** | React 18.2, Vite, React Query (TanStack), TailwindCSS 3.3, Framer Motion, React Router DOM |
| **Backend API** | Node.js 20, Express, Mongoose ODM, MongoDB Atlas, JWT (access + refresh), Socket.IO, Zod validation |
| **Mobile App** | Expo 51, React Native 0.74, Expo Router, AsyncStorage, MMKV, Expo‑GL‑Map, expo‑camera, expo‑haptics |
| **Database** | MongoDB Atlas (cloud), GeoJSON 2dsphere indexes on `Shop.location` and `Visit.checkInLocation` |
| **Authentication** | Access token (15 min, `Authorization: Bearer`) + Refresh token (7 d, HTTP‑only cookie `nff_refresh`) + tokenVersion rotation |
| **Monorepo** | pnpm workspaces, turbo build orchestrator |
| **Design System** | `@nexus/ui‑tokens` (shared colors, radii, shadows, fonts between web & mobile) |
| **Deployment** | Frontend: Vercel · Backend: Render · Database: MongoDB Atlas |

---

## Architecture Overview

```mermaid
flowchart TD
    subgraph Web "React Web Dashboard"
        direction LR
        W1[Vite + React] -->|React Query| W2[API Calls]
        W2 -->|HTTP + WS| A[Backend API]
        W3[Socket.IO] -->|real‑time updates| W2
    end

    subgraph Mobile "React Native Mobile App"
        direction LR
        M1[Expo Router] -->|API Calls| A
        M2[Socket.IO‑client] -->|real‑time updates| A
        M3[AsyncStorage/MMKV] -->|offline queue| M4[Offline‑First Sync]
        M5[expo‑location] -->|GPS| A
        M6[expo‑camera] -->|selfies| A
    end

    subgraph API "Node.js + Express + MongoDB"
        direction LR
        A -->|Mongoose| DB[(MongoDB Atlas)]
        A -->|JWT + Cookie| Auth[Auth Service]
        A -->|Socket.IO| RS[Real‑time Service]
        RS -->|emit| M[Mobile] & W[Web]
    end

    style Web fill:#e3f2fd,stroke:#1976d2,stroke-width:2px
    style Mobile fill:#e8f5e9,stroke:#388e3c,stroke-width:2px
    style API fill:#fff3e0,stroke:#f57c00,stroke-width:2px
    style DB fill:#ffebee,stroke:#c62828,stroke-width:2px
```

---

## Quick Start

### Prerequisites

- **Node.js** >=20
- **pnpm** >=9.12.3
- **MongoDB Atlas** cluster (free tier OK)
- **Vercel** account (for web deployment)
- **Render** account (for backend deployment)
- **Expo** account (for mobile build)
- **Git** repository

### 1. Install & Run Backend

```bash
cd apps/api
pnpm install
cp .env.example .env          # fill in MONGODB_URI, JWT secrets
pnpm seed                   # creates default manager
pnpm dev                    # runs: tsx watch src/server.ts
```

Backend runs on `http://localhost:4000` by default.

### 2. Run Web Dashboard

```bash
cd apps/web
pnpm install
cp .env.example .env          # set VITE_API_URL=http://localhost:4000
pnpm dev                    # runs: vite
```

Web app runs on `http://localhost:5173` by default.

### 3. Run Mobile App

```bash
cd apps/mobile
pnpm install
cp .env.example .env          # set EXPO_PUBLIC_API_URL=http://localhost:4000
npx expo start                # opens Expo Dev Server
# Then:
#   iOS:  press 'i' or run `npx expo run:ios`
#   Android: press 'a' or run `npx expo run:android`
#   Web:  press 'w' or run `npx expo start --web`
```

### 4. Open the Apps

- **Web**: http://localhost:5173  (login: manager credentials from seed)
- **Mobile**: scan QR from Expo Dev Server on your phone/tablet
- **API**: http://localhost:4000/api/health (should return `{"success":true}`)

---

## Environment Variables

| File | Variable | Required? | Description |
|------|----------|-----------|-----------|
| **apps/api/.env** | `MONGODB_URI` | Yes | MongoDB Atlas connection string (e.g. `mongodb+srv://user:pass@cluster0.xyz.mongodb.net/nff`) |
| | `JWT_ACCESS_SECRET` | Yes | Secret for access‑token signing |
| | `JWT_REFRESH_SECRET` | Yes | Secret for refresh‑token signing |
| | `JWT_ACCESS_EXPIRES_IN` | No | Default: `15m` |
| | `JWT_REFRESH_EXPIRES_IN` | No | Default: `7d` |
| | `CORS_ORIGINS` | No | Comma‑separated list; default `http://localhost:5173,http://localhost:8081` |
| | `GEOFENCE_METERS` | No | Distance in meters for check‑in validation; default `100` |
| | `BYPASS_GEOFENCE` | No | Set `true` only for testing; default `false` |
| **apps/web/.env** | `VITE_API_URL` | Yes | Base API URL, e.g. `http://localhost:4000` or `https://your‑render‑service.onrender.com` |
| **apps/mobile/.env** | `EXPO_PUBLIC_API_URL` | Yes | API URL used by the mobile app; same as `VITE_API_URL` |
| | `EXPO_PUBLIC_GOOGLE_MAPS_KEY` | No | If Google Maps is used instead of OSM |
| | `GOOGLE_MAPS_API_KEY` | No | Same as above, for `expo‑maps` |

---

## Demo Credentials

| Role | Email | Password |
|------|-------|----------|
| **Manager** | `manager@nexus.local` | `manager123` |
| **Agent** (any distributor) | `agent@nexus.local` | `agent123` |
| **Distributor** | `distributor@nexus.local` | `distributor123` |

These users are created by `pnpm seed` in `apps/api/src/scripts/seed.ts`. Passwords are hashed with bcryptjs cost 12.

---

## Deployment

| Component | Platform | Command |
|-----------|----------|---------|
| **Frontend (Web)** | Vercel | Connect repo → Set `VITE_API_URL` env var → Auto‑deploy on push |
| **Backend (API)** | Render | Create Web Service, root `apps/api`, Build `pnpm build`, Start `node dist/server.js`, add env vars from `apps/api/.env` |
| **Database** | MongoDB Atlas | Create cluster, add IP whitelist `0.0.0.0/0`, get connection string, use in `MONGODB_URI` |
| **Mobile (APK)** | Expo EAS | `eas build -p android --profile preview`, then download from Expo Dashboard |

### Free‑Tier Limits

- **Render**: Web service sleeps after 15 min of inactivity (cold start 30‑50 s)
- **MongoDB Atlas**: Free tier 512 MB storage, 10 k records
- **Vercel**: 100 GB bandwidth/month, unlimited deployments

---

## Project Structure

```
Nexus FieldForce/
├─ completed.txt              # Phase status
├─ package.json               # Root: pnpm scripts, engines, overrides
├─ turbo.json                 # Turbo repo orchestration
├─ pnpm-workspace.yaml        # pnpm workspaces: apps/ + packages/
├─ .env.example               # Redirects to app‑specific .env.example
├─ apps/
│  ├─ api/                    # Node.js + Express + MongoDB
│  │  ├─ src/
│  │  │  ├─ server.ts         # Express app creation + DB connect + listen
│  │  │  ├─ routes/           # All API routes (auth, visits, shops, orders, etc.)
│  │  │  ├─ controllers/      # Route handlers
│  │  │  ├─ models/           # Mongoose schemas: User, Shop, Route, Order, Visit, VisitReport, AuditLog
│  │  │  ├─ services/        # Business logic (auth, visit, shop, route, order services)
│  │  │  ├─ middleware/       # auth.ts, validate.ts, error.ts, asyncHandler
│  │  │  ├─ lib/              # http.ts (Axios client), socket.ts (API init), endpoints.ts (helpers)
│  │  │  ├─ scripts/          # seed.ts (creates default manager)
│  │  │  └─ .env.example
│  │  └─ package.json         # api scripts: dev/build/start/test/seed
│  ├─ web/                      # React Vite dashboard
│  │  ├─ src/
│  │  │  ├─ pages/            # Login, Dashboard, LiveAgents, Orders, Agents, Routes, Shops, Settings, Distributor
│  │  │  ├─ components/        # Topbar, Sidebar, StatCard, StatusBadge, Drawer, EmptyState, PageHeader
│  │  │  ├─ lib/              # api/http.ts, api/endpoints.ts, auth.tsx, socket.tsx, theme.tsx
│  │  │  ├─ App.tsx           # AuthProvider + Router
│  │  │  ├─ index.css          # Global styles + body::before radial gradient (Cosmic Nebula)
│  │  │  └─ tailwind.config.js
│  │  └─ package.json          # web scripts: dev/build/preview/test
│  ├─ mobile/                     # React Native + Expo
│  │  ├─ app/                     # Expo‑Router screens: login, (tabs)/index/route/orders/profile
│  │  │  ├─ _layout.tsx         # AuthProvider + RootNavigator + splash‑screen handling
│  │  │  ├─ (tabs)/_layout.tsx  # Tabs layout with cosmo‑nebula colors
│  │  │  ├─ login.tsx           # Agent login form
│  │  │  ├─ src/
│  │  │  │  ├─ lib/           # api.ts, endpoints.ts, auth.tsx, storage.ts, offlineQueue.ts
│  │  │  │  ├─ components/    # ProgressRing, MapView, AgentMarkers, etc.
│  │  │  │  └─ styles/        StyleSheet.create() using @nexus/ui‑tokens
│  │  │  └─ package.json        # mobile scripts: dev/android/ios/web/test
│  │  └─ package.json
│  └─ distributor/              # (future/read‑only)
│
├─ packages/
│  ├─ ui-tokens/                # Shared design tokens (colors, radii, shadows, fonts, spacing, motion)
│  │  ├─ src/index.ts
│  │  └─ src/tokens.css
│  ├─ shared-types/             # Shared TypeScript types (if any)
│  └─ api-client/               # Generated or hand‑crafted API client
│
├─ docs/                        # ← Documentation lives here (created in this task)
│  ├─ ARCHITECTURE.md
│  ├─ DATABASE.md
│  ├─ API.md
│  ├─ SECURITY.md
│  ├─ DEPLOYMENT.md
│  ├─ USER_GUIDE.md
│  ├─ CONTRIBUTING.md
│  ├─ CHANGELOG.md
│  ├─ FEATURES.md
│  ├─ SCREENSHOTS/
│  │  └─ README.md
│  └─ ...
├─ completed.txt
└─ README.md                    # This file
```

---

## Available Scripts

| Script | Package | Description |
|--------|---------|-------------|
| `dev` | Root | `turbo run dev --parallel` (starts web, api, mobile in parallel) |
| `build` | Root | `turbo run build` |
| `lint` | Root | `turbo run lint` |
| `typecheck` | Root | `turbo run typecheck` |
| `test` | Root | `turbo run test` |
| `format` | Root | `prettier --write "**/*.{ts,tsx,js,jsx,json,md,yml,yaml,css}"` |
| `format:check` | Root | `prettier --check "**/*.{ts,tsx,js,jsx,json,md,yml,yaml,css}"` |
| `dev` | apps/api | `tsx watch src/server.ts` |
| `build` | apps/api | `tsc -p tsconfig.json` |
| `start` | apps/api | `node dist/server.js` |
| `seed` | apps/api | `tsx src/scripts/seed.ts` |
| `dev` | apps/web | `vite` |
| `build` | apps/web | `vite build` |
| `preview` | apps/web | `vite preview` |
| `dev` | apps/mobile | `expo start` |
| `android` | apps/mobile | `expo run:android` |
| `ios` | apps/mobile | `expo run:ios` |
| `web` | apps/mobile | `expo start --web` |
| `test` | apps/mobile | `vitest run --passWithNoTests` |

---

## Documentation

- [ARCHITECTURE.md](docs/ARCHITECTURE.md) — System overview, architecture diagrams, auth flow, geofencing, offline‑first
- [DATABASE.md](docs/DATABASE.md) — MongoDB collections, schemas, indexes, ERD, migrations
- [API.md](docs/API.md) — All endpoints, request/response formats, WebSocket events, rate limits, error codes
- [SECURITY.md](docs/SECURITY.md) — Security philosophy, auth, RBAC, geofencing, fraud prevention, threat model
- [DEPLOYMENT.md](docs/DEPLOYMENT.md) — Vercel + Render + MongoDB Atlas setup, env vars, post‑deployment checklist
- [USER_GUIDE.md](docs/USER_GUIDE.md) — How to use the system (manager, agent, distributor), FAQ, tips
- [CONTRIBUTING.md](docs/CONTRIBUTING.md) — Development workflow, code style, PR process
- [CHANGELOG.md](docs/CHANGELOG.md) — Version history of all changes
- [FEATURES.md](docs/FEATURES.md) — Master feature list with matrix
- [SCREENSHOTS/README.md](docs/SCREENSHOTS/README.md) — List of screenshot files and which page each captures

---

## License

**MIT License** — Copyright (c) 2026 Nexus FieldForce. See `LICENSE` for details.