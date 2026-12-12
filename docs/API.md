# API

> Phase 3 core endpoints + Phase 4 web dashboard consumption. Examples use dummy data only. No real secrets.

## Base URL (local)
- `http://localhost:4000` (configurable via `PORT`)

## Auth & headers
- Auth endpoints set/expect refresh cookie: `nff_refresh` (httpOnly, path `/auth`).
- Protected endpoints: `Authorization: Bearer <accessToken>`.

## Error shape
```json
{ "success": false, "message": "Human readable message", "code": "ERROR_CODE" }
```

## Health
### `GET /health`
```json
{ "success": true, "data": { "status": "ok", "service": "nexus-fieldforce-api", "time": "2026-01-01T00:00:00.000Z" } }
```

## Auth
### `POST /auth/login`
Request:
```json
{ "email": "manager@example.local", "password": "Password123!" }
```
Response `200` (sets refresh cookie):
```json
{ "success": true, "data": { "user": { "id": "<id>", "name": "Local Manager", "email": "manager@example.local", "role": "manager", "distributorId": "<id>", "isActive": true }, "accessToken": "<jwt>" } }
```

### `POST /auth/refresh`
Uses `nff_refresh` cookie. Response `200` returns rotated tokens/session user:
```json
{ "success": true, "data": { "user": { "id": "<id>", "role": "manager" }, "accessToken": "<jwt>" } }
```

### `POST /auth/logout` (auth)
Clears refresh cookie and revokes refresh token.
```json
{ "success": true, "data": { "loggedOut": true } }
```

### `GET /me` (auth)
```json
{ "success": true, "data": { "user": { "id": "<id>", "email": "manager@example.local", "role": "manager" } } }
```

### `POST /users` (manager/distributor)
Creates a user in distributor scope (manager can create agents only).
```json
{ "name": "Agent One", "email": "agent@example.local", "phone": "0000000000", "password": "Password123!", "role": "agent" }
```

## Shops
### `POST /shops` (manager/distributor)
```json
{ "name": "Shop A", "address": "Street 1", "location": { "type": "Point", "coordinates": [31.2357, 30.0444] }, "contactPerson": "Owner", "phone": "0000000000" }
```

### `GET /shops` (auth)
Returns distributor-scoped shops.

### `GET /shops/nearby?lng=31.2357&lat=30.0444&radiusMeters=100` (auth)
Returns shops within radius (meters) using Mongo `$near`.

## Routes
### `POST /routes` (manager/distributor)
```json
{ "agentId": "<agentId>", "date": "2026-04-10T00:00:00.000Z", "stops": [ { "shopId": "<shopId>", "order": 1 } ] }
```

### `GET /routes/today?date=2026-04-10T00:00:00.000Z` (agent)
Returns the agent route for the day (defaults to today) with populated shop info.

### `GET /routes?date=2026-04-10T00:00:00.000Z` (manager/distributor)
Lists distributor routes (optional date filter).

## Visits / Check-in
### `POST /visits/checkin` (agent)
Server enforces: rejects `isMockLocation=true`; validates shop ownership/scope; geofence 100m via `$near`.
```json
{ "shopId": "<shopId>", "location": { "type": "Point", "coordinates": [31.2357, 30.0444] }, "gpsAccuracyMeters": 12, "isMockLocation": false, "deviceInfo": "Pixel 8" }
```
Errors: `400 MOCK_LOCATION_REJECTED`, `400 OUTSIDE_GEOFENCE`.

### `POST /visits/:id/report` (agent)
```json
{ "report": "Visited, stocked shelves.", "checkOutAt": "2026-04-10T10:30:00.000Z" }
```

## Orders
### `POST /orders` (agent)
Server calculates `totalAmount` (client total is not trusted).
```json
{ "shopId": "<shopId>", "visitId": "<visitId>", "items": [ { "sku": "SKU1", "name": "Item 1", "qty": 2, "unitPrice": 10.5 } ] }
```
Response includes `totalAmount` (e.g. `21`).

### `GET /orders/my` (agent)
### `GET /orders` (manager/distributor)

## Manager
### `GET /manager/live-agents` (manager/distributor)
Returns agents with latest check-in (last 8 hours) for distributor scope.

## Uploads
### `POST /uploads/selfie` (auth, multipart/form-data)
- field: `selfie` (jpeg/png/webp, max `MAX_UPLOAD_MB`)
- stored under `uploads/selfies/<userId>/<uuid>.<ext>` with random filename
```json
{ "success": true, "data": { "file": { "path": "uploads/selfies/<userId>/<uuid>.jpg", "mimeType": "image/jpeg", "size": 12345 } } }
```

### `GET /uploads/selfies/:userId/:filename` (auth)
Ownership-checked serving route (agent own files only; manager/distributor only for distributor-linked visit selfie). No directory listing.

## Realtime (Socket.IO)
- Connect with JWT: `io(url, { auth: { token: "<accessToken>" } })`
- Server joins distributor/manager rooms.
- Events emitted to managers/distributor room: `agent:checkin`, `order:placed`.
## Web dashboard (Phase 4)
- Login via `POST /auth/login` (stores access token in memory; refresh uses `nff_refresh` httpOnly cookie).
- Protected routes call `/me` (session restore via `/auth/refresh` on 401).
- Live agents: `GET /manager/live-agents` (polled) + Socket.IO `agent:checkin` for realtime prepend/refresh.
- Orders: `GET /orders` (polled) + Socket.IO `order:placed` triggers refetch.
- Routes: `GET /routes?date=<iso>` (date picker).
- Shops: `GET /shops`.

## Mobile auth note
- Native clients may send refresh token in JSON body: `POST /auth/refresh { "refreshToken": "<jwt>" }`.
- Login/refresh responses include `refreshToken` for native client storage; web continues to use httpOnly cookie.
