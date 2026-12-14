# Architecture

## System Overview

Nexus FieldForce is a three‑tier, role‑based field‑sales management system with three user roles:

- **Agent** (field worker): Check‑ins at shops, order creation, visit reports, GPS‑driven routing.
- **Manager** (regional/area lead): Dashboard KPIs, live‑agent map, route creation, shop management, PDF/Excel exports.
- **Distributor** ( umbrella over one or more managers): Read‑only agent/shop overview, scoped data access.

Data flows from the mobile app (GPS, selfies, orders) → backend API (validation, persistence) → MongoDB Atlas → web dashboard (real‑time updates) and vice‑versa. All communication between client and server goes through authenticated API calls (JWT access token + refresh cookie) and Socket.IO for real‑time events.

---

## High‑Level Architecture

```mermaid
flowchart TB
    subgraph Web "React Web Dashboard"
        W1[Vite + React] -->|React Query| A[Backend API]
        W2[Socket.IO-client] -->|real‑time events| A
    end

    subgraph Mobile "React Native Mobile App"
        M1[Expo Router] -->|API calls (Axios)| A
        M2[Socket.IO-client] -->|real‑time events| A
        M3[AsyncStorage / MMKV] -->|offline queue| M4[Sync Module]
        M5[expo‑location] -->|GPS + geofence| A
        M6[expo‑camera] -->|selfie upload| A
    end

    subgraph API "Node.js + Express + MongoDB"
        A -->|Mongoose ODM| DB[(MongoDB Atlas)]
        A -->|JWT + HTTP-only cookie| Auth[Auth Service]
        A -->|Socket.IO| RS[Real‑time Service]
        RS -->|emit to rooms| M[Mobile] & W[Web]
    end

    style Web fill:#e3f2fd,stroke:#1976d2,stroke-width:2px
    style Mobile fill:#e8f5e9,stroke:#388e3c,stroke-width:2px
    style API fill:#fff3e0,stroke:#f57c00,stroke-width:2px
    style DB fill:#ffebee,stroke:#c62828,stroke-width:2px
```

---

## Monorepo Structure

This project uses **turborepo** + **pnpm workspaces** to coordinate three packages:

- **apps/api**: Express + Mongoose server (port 4000)
- **apps/web**: React + Vite dashboard
- **apps/mobile**: Expo + React Native mobile app
- **packages/ui-tokens**: Shared design‑token library (colors, radii, shadows, fonts, spacing, motion) used by both web and mobile
- **packages/shared-types**, **packages/api-client**: Optional shared types & client

Turborepo provides:

- `turbo run dev --parallel` to start all three fronts simultaneously
- `turbo run build` to build all packages
- Caching so only changed packages rebuild
- Consistent TypeScript config across the repo

---

## Frontend Architecture (Web)

- **Routing**: React Router DOM with a `ProtectedLayout` wrapper around all dashboard pages.
- **Data fetching**: TanStack React Query (`useQuery`, `useMutation`) with 30‑second refetch intervals and background retries.
- **State management**: React Context (`AuthContext`) for auth status + user; local state for forms and modals.
- **Styling**: TailwindCSS 3.3 with design tokens from `@nexus/ui‑tokens` (colors primary `#7C5CFF`, accent `#22D3EE`, etc.; radii; shadows). Global `index.css` adds a subtle `body::before` radial gradient (violet → cyan) for the "Cosmic Nebula" theme.
- **Animations**: Framer Motion for page transitions, StatCard count‑up, Drawer slide‑in, StatusBadge pulse.
- **Real‑time**: Socket.IO client connects with Bearer token from `AuthContext`; listens for `agent:checkin` and `order:placed` events; updates UI instantly.
- **Pages** (8 public/protected): Login, Dashboard, LiveAgents, Orders, Agents, Routes, Shops, Settings/Distributor.

---

## Mobile Architecture

- **Navigation**: Expo Router with nested tabs `(tabs)` containing `index` (Home), `route` (Route screen), `orders` (Orders screen), `profile` (Profile screen).
- **Authentication**: Tokens stored in `AsyncStorage`/localStorage; `bootstrapAuthToken()` loads them on app start; auto‑refresh on 401.
- **GPS & Geofence**: `expo‑location` requests foreground permission; on check‑in the server validates the shop is within `GEOFENCE_METERS` (default 100 m) via a `$near` query; mock locations are detected and blocked.
- **Offline‑first**: All actions are queued in MMKV‑backed storage via the `offlineQueue` module. When NetInfo detects connectivity, `syncQueue()` processes:
  - **Check‑ins**: `createVisitCheckin` + optional `uploadSelfie`
  - **Orders**: `createOrder`
- **Map**: `react‑native‑maps` with `Circle` (geofence radius), `Marker` (agent/shop locations), `Polyline` (route path).
- **Features**: Selfie capture (`expo‑camera`), voice‑to‑text (`@react‑native‑voice`), Quick Reorder from last order, VisitReport chips + emojis, PDF report generation.

---

## Backend Architecture

The API follows a **layered architecture** (routes → controllers → services → models) with a strong middleware chain:

1. **Helmet** — security headers
2. **CORS** — whitelisted origins from `CORS_ORIGINS`
3. **Rate limiter** — `300 requests / 15 min` general, `10 / 15 min` auth
4. **JSON parser** + **Zod validation** on every body/query/param
5. **Auth middleware** — `requireAuth` extracts access token (header or query); `requireRole(...roles)` checks role inclusion; distributor‑scoping via `req.distributorId`
6. **Error handler** — `AppError` class with status code + message; pino logger with redacted secrets
7. **Route handlers** — each delegates to a service function; services return `{ success, data, message }` responses

### Service Layer

- **authService**: login, refreshSession, logout, getMe, registerUser, deleteUser
- **visitService**: checkIn (with geofence validation), route status updates, distributorSocket emit on `agent:checkin`
- **shopService**: createShop, listShops, nearbyShops search (2dsphere `$near`)
- **routeService**: createRoute (with stop validation), getMyRouteForDate, listRoutesForManager, deleteRoute
- **orderService**: createOrder (server‑calculates `totalAmount`, emits `order:placed` via Socket.IO), listMyOrders, listOrdersForManager

### Socket.IO Server

- **Rooms**: `user:${user.id}`, `distributor:${user.distributorId}`, `managers:${user.distributorId}`
- **Connection middleware**: verifies access token from query `auth` or header; on success joins user/distributor/manager rooms
- **Events used**:
  - `agent:checkin` — payload `{ visitId, shopId, agentId, location, gpsAccuracy }` — emitted to `distributor:${distributorId}` and `managers:${user.distributorId}`
  - `order:placed` — payload `{ orderId, agentId, shopId, totalAmount }` — same rooms

---

## Real‑time Architecture

### Socket.IO Event Flow

```mermaid
sequenceDiagram
    participant A as Agent (Mobile)
    participant B as Backend API
    participant D as Distributor Dashboard (Web)
    participant M as Other Managers (Web)

    A->>B: POST /visits/checkin (geofence‑validated)
    B->>DB: Create Visit + update Route status
    B->>RS: emit(agent:checkin, payload)
    RS->>D: Socket.IO room "managers:{distributorId}" -> render live update
    RS->>M: same room -> render live update
```

### Order‑Placed Flow

```mermaid
sequenceDiagram
    participant A as Agent (Mobile)
    participant B as Backend API
    participant D as Distributor Dashboard (Web)
    participant O as Other Manager (Web)

    A->>B: POST /orders (items, shop, agent)
    B->>DB: Create Order, calculate totalAmount
    B->>RS: emit(order:placed, payload)
    RS->>D: Socket.IO room "managers:{distributorId}" -> KPI card refresh, toast
    RS->>O: same room -> toast + order table update
```

---

## Authentication Flow

### Web Login (sequence diagram)

```mermaid
sequenceDiagram
    participant U as User
    participant F as Frontend (Web)
    participant A as API
    participant C as Cookie

    U->>F: email + password
    F->>A: POST /auth/login
    A-->>F: { success, user, refreshToken }
    F->>C: Set-Cookie: nff_refresh=refreshToken; HttpOnly
    F->>U: login success → redirect /dashboard
    F->>AuthContext: setStatus(authenticated), setUser(user)

    %% Refresh on startup
    F->>A: GET /auth/refresh (on mount)
    A-->>F: new access token
    F->>C: Set-Cookie: nff_refresh=newRefreshToken (rotation)
```

### Mobile Login (sequence diagram)

```mermaid
sequenceDiagram
    participant U as User
    participant F as Frontend (Mobile/Expo)
    participant A as API
    participant S as AsyncStorage

    U->>F: email + password
    F->>A: POST /auth/login
    A-->>F: { success, accessToken, refreshToken }
    F->>S: setTokens(accessToken, refreshToken)
    F->>U: login success → redirect to /(tabs)
    F->>AuthContext: setStatus(authenticated), setUser(user)

    %% Bootstrap on start
    F->>A: bootstrapAuthToken()
    A-->>F: { valid, user } || { invalid, clearTokens }
    F->>S: clearTokens (on invalid)
```

---

## Geofencing Flow

```mermaid
sequenceDiagram
    participant A as Agent (Mobile)
    participant B as Backend API
    participant S as Shop DB (MongoDB, 2dsphere index)

    A->>B: GPS location + shopId (from route)
    B->>S: $near query, Shop.location within GEOFENCE_METERS (100m)
    alt Shop found within radius
        B->>A: 200 OK + Visit created
        B->>DB: Update Route stop status → "visited"
        B->>RS: emit(agent:checkin, payload)
    else No shop within radius
        B->>A: 400 "Outside allowed check‑in radius"
    end
```

### Mock‑Location Detection

- On check‑in, the app requests `expo‑location` permission and obtains the location.
- If the OS reports `mocked: true`, the check‑in is **rejected** with `"Mock location detected"` error.
- The server also validates `gpsAccuracyMeters` (must be ≤ accuracy threshold).

---

## Offline‑First Flow

```mermaid
flowchart TD
    A[Agent opens app] -->|NetInfo online?| B{Connectivity}
    B -- Online --> C[Process pending queue]
    B -- Offline --> D[Queue action locally]
    D -->|QueueItem type| E[checkin: createVisitCheckin + uploadSelfie]
    D -->|QueueItem type| F[order: createOrder]
    E -->|Success| G[Remove from queue]
    F -->|Success| G
    G --> H[NetInfo listener auto‑syncs]
    H -->|Back online| C
```

### QueueItem Types

| Type | Payload | Service Call |
|------|---------|-------------|
| `checkin` | shopId, location, gpsAccuracy, isMockLocation, deviceInfo, routeId, selfieUrl | `createVisitCheckin` + optional `uploadSelfie` |
| `order` | shopId, items (array) | `createOrder` |

`syncQueue()` is triggered by the NetInfo event listener `startQueueAutoSync()`.

---

## Data Flow (Order Placement End‑to‑End)

```mermaid
flowchart TD
    A[Agent selects shop & items] --> B[POST /orders]
    B --> C[Server: validate + calculate totalAmount]
    C --> D[Create Order doc in MongoDB]
    D --> E[emit(order:placed, payload)]
    E --> F[Socket.IO rooms: managers:{distId}, user:{userId}]
    F --> G[Web KPI card refresh + toast]
    F --> M[Mobile orders list auto‑reload]
    G & M --> H[User sees new order instantly]
```

---

## Design System

- **Shared package**: `@nexus/ui‑tokens` (`packages/ui‑tokens/src/index.ts` + `tokens.css`)
- **Cosmic Nebula palette**: `bg #08090D`, `surface #111318`, `card #171A21`, `border #262A35`, `primary #7C5CFF`, `primaryHover #8B6FFF`, `accent #22D3EE`, `accent2 #F472B6`, `success #10B981`, `warning #F59E0B`, `danger #F43F5E`, `text #F1F5F9`, `muted #8B93A5`
- **Gradients**: `gradientPrimary: linear‑gradient(135deg, #7C5CFF 0%, #22D3EE 100%)`, `gradientAccent: linear‑gradient(135deg, #F472B6 0%, #7C5CFF 100%)`
- **Used across**: Web Tailwind config, mobile StyleSheet.create(), CSS custom properties (`--nb‑*), CSS utilities (`.gradient‑primary`, `.gradient‑accent`)
- **Radii**: card `16px`, button `10px`, pill `999px`
- **Shadows**: card `0 8px 24px rgba(0,0,0,0.35)`, primary/accent glows
- **Fonts**: `Plus Jakarta Sans` (heading), `Inter` (body)
- **Spacing**: `xs 4px` through `2xl 48px`
- **Motion**: `durationFast 150`, `durationBase 220`, `durationSlow 360`, `cubic‑bezier(0.2,0.8,0.2,1)`

---