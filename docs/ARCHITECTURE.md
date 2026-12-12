# Architecture

> Phase 1 scaffold. Diagrams will be expanded in Phase 6.

## System overview (Mermaid)

```mermaid
flowchart LR
  subgraph Clients
    W[Manager Web\nReact + Vite]
    M[Agent Mobile\nExpo RN]
  end
  subgraph Backend
    API[Express API\nNode 20]
    WS[Socket.IO]
  end
  DB[(MongoDB\nlocal)]
  FS[(Local uploads\napps/api/uploads)]

  W -->|REST + JWT| API
  M -->|REST + JWT| API
  W <-->|realtime| WS
  M -->|realtime| WS
  API --> DB
  API --> FS
```

## ERD (planned)

```mermaid
erDiagram
  Distributor ||--o{ User : has
  Distributor ||--o{ Shop : owns
  User ||--o{ Route : assigned
  Route ||--o{ Visit : includes
  Shop ||--o{ Visit : visited
  Visit ||--o{ Order : produces
  User ||--o{ AuditLog : generates

  User {
    string name
    string email
    string phone
    string passwordHash
    enum role
    objectId distributorId
    bool isActive
    date lastLoginAt
  }
  Shop {
    string name
    string address
    point location
    objectId distributorId
  }
  Route {
    objectId agentId
    date date
    array stops
    string status
  }
  Visit {
    objectId agentId
    objectId shopId
    objectId routeId
    date checkInAt
    point checkInLocation
    string selfieUrl
    bool isMockLocation
  }
  Order {
    objectId visitId
    objectId shopId
    objectId agentId
    array items
    number totalAmount
    string status
  }
```

## Check-in sequence (planned)

```mermaid
sequenceDiagram
  participant A as Agent App
  participant API as Express API
  participant DB as MongoDB
  A->>API: POST /visits/checkin (GPS, isMockLocation)
  API->>API: Zod validate + auth + RBAC
  API->>API: reject if isMockLocation
  API->>DB: $near query (100m geofence)
  DB-->>API: shop within range?
  API->>DB: create Visit + AuditLog
  API-->>A: 201 {visit}
  API-->>A: socket agent:checkin
```

## Phase 4 web dashboard notes
- `apps/web` is a React Router dashboard (login + protected layout) using TanStack Query for server state.
- Auth: access token kept in memory; refresh token stays in httpOnly cookie and is rotated via `/auth/refresh` on 401.
- Realtime: Socket.IO client connects with JWT and listens for `agent:checkin` / `order:placed` to update manager views.
- Map: Leaflet + OpenStreetMap tiles show latest agent check-in locations (no Google Maps key required).
## Mobile (Phase 5)
- Expo Router agent app with login, today route, GPS check-in (mock-location blocked client+server), optional selfie upload, order placement, and profile/logout.
- Tokens: access token in memory; refresh token stored in SecureStore. Refresh endpoint also accepts `{ refreshToken }` for native clients.
