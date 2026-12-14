# API

## API Conventions

### Base URL

- **Development**: `http://localhost:4000`
- **Production**: `https://<your-render-service>.onrender.com`
- **Frontend env var**: `VITE_API_URL` (web) / `EXPO_PUBLIC_API_URL` (mobile)

### Response Format

```json
{
  "success": true,     // false for errors
  "data": { … },       // payload (omitted on error)
  "message": "OK",     // human‑readable description
  "code": "string"     // optional error code (matches Error Codes table)
}
```

### Error Format

```json
{
  "success": false,
  "message": "Description of what went wrong",
  "code": "ERR_XXX"     // matches an entry in the Error Codes table
}
```

### Status Codes

| Code | Meaning | When |
|------|---------|------|
| `200` | OK | Successful GET, POST (with data) |
| `201` | Created | POST that creates a new resource |
| `400` | Bad Request | Validation failure, geofence outside radius, mock location detected |
| `401` | Unauthorized | Missing/invalid token, token rotated, refresh needed |
| `403` | Forbidden | Role check failed, distributor scoping violation |
| `429` | Too Many Requests | Rate limit exceeded |
| `500` | Internal Server Error | Unexpected error (logged with pino) |

---

## Authentication

- **Access token**: JWT, signed with `JWT_ACCESS_SECRET`, expires in `15m` (`JWT_ACCESS_EXPIRES_IN`).
- **Delivery**: `Authorization: Bearer <token>` header **or** query param `?token=<token>`.
- **Refresh token**: HTTP‑only cookie named `nff_refresh`, expires in `7d` (`JWT_REFRESH_EXPIRES_IN`).
- **Rotation**: Each refresh increments `User.tokenVersion`; old tokens are invalidated.
- **Refresh flow**: Client calls `POST /auth/refresh` (no auth header needed; cookie sent automatically via `withCredentials: true` on the Axios instance).
- **Logout**: `POST /auth/logout` clears the refresh cookie and increments `tokenVersion`.

### Web Axios instance (`src/lib/api/http.ts`)

```ts
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  withCredentials: true,        // sends cookie on every request
});
api.interceptors.request.use((config) => {
  const token = getAccessToken(); // from AuthContext / AsyncStorage
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
```

### Mobile Axios instance (`apps/mobile/src/lib/api.ts`)

- Same base URL pattern (`EXPO_PUBLIC_API_URL`).
- Access token from `AsyncStorage`/`localStorage`.
- Automatic 401 → refresh using stored refresh token.

---

## Endpoints

All endpoints return the standard `{ success, data, message, code }` shape.

### Auth

| Method | Path | Role | Request Body | Response (200) | Error |
|--------|------|------|--------------|----------------|-------|
| `POST` | `/auth/login` | any | `{ email, password }` (validated by `loginSchema`) | `{ user: { id, name, email, role, distributorId }, accessToken, refreshToken }` | `401` invalid credentials |
| `POST` | `/auth/refresh` | any | (cookie `nff_refresh`) | `{ accessToken, refreshToken }` (rotated) | `401` invalid/expired refresh |
| `GET` | `/me` | any | — | `{ user: { id, name, email, role, distributorId } }` | `401` no token |
| `POST` | `/users` | manager | `{ name, email, password, role: 'agent' }` (validated by `registerUserSchema`) | `{ user: { id, name, email, role } }` | `403` non‑manager, `409` duplicate email |
| `DELETE` | `/users/:id` | manager | — | `{ success: true }` | `403` non‑manager, `404` not found |

### Users

| Method | Path | Role | Request Body | Response | Error |
|--------|------|------|--------------|----------|-------|
| `POST` | `/users` | manager | see above | see above | see above |
| `DELETE` | `/users/:id` | manager | — | `{ success: true }` | `403`, `404` |

### Visits

| Method | Path | Role | Request Body | Response | Error |
|--------|------|------|--------------|----------|-------|
| `POST` | `/visits/checkin` | agent | `{ shopId, location: [lng, lat], gpsAccuracyMeters, routeId, isMockLocation, selfieUrl? }` (validated by `checkInSchema`) | `{ visit: Visit doc, routeUpdated: boolean }` | `400` outside geofence, `400` mock location detected |
| `GET` | `/visits` | manager\|distributor\|agent | `{ page?: number, limit?: number, status? }` | `{ visits: Visit[], total: number, page, pages }` | — |
| `POST` | `/visits/:id/report` | agent | `{ outcome, interestLevel, stockStatus, competitorActivity, discussionSummary, ownerFeedback, nextAction, nextActionDate? }` (validated by `visitReportSchema`) | `{ report: VisitReport doc }` | `401` not agent, `404` visit not owned |
| `GET` | `/visits/:id/pdf` | manager\|distributor | — | (binary PDF) | `403` unauthorized role, `404` not found |

### Shops

| Method | Path | Role | Request Body | Response | Error |
|--------|------|------|--------------|----------|-------|
| `POST` | `/shops` | manager\|distributor | `{ name, address, location: [lng, lat], contactPerson?, phone? }` (validated by `createShopSchema`, requires `2dsphere` valid coords) | `{ shop: Shop doc }` | `400` invalid GeoJSON |
| `GET` | `/shops` | distributor\|agent | `{ distributorId?, isActive? }` | `{ shops: Shop[] }` | — |
| `GET` | `/shops/nearby` | any | `{ latitude, longitude, maxDistance? }` (maxDistance defaults to `GEOFENCE_METERS`) | `{ shops: Shop[] }` | — |

### Orders

| Method | Path | Role | Request Body | Response | Error |
|--------|------|------|--------------|----------|-------|
| `POST` | `/orders` | agent | `{ shopId, items: [{ sku, name, qty, unitPrice }] }` (validated by `createOrderSchema`) | `{ order: Order doc, totalAmount }` (server calculates `totalAmount`) | `400` validation, `403` not agent |
| `GET` | `/orders/my` | agent | — | `{ orders: Order[] }` | — |
| `GET` | `/orders` | manager\|distributor | `{ status?, agentId?, distributorId?, page?, limit? }` | `{ orders: Order[], total: number }` | — |

### Manager

| Method | Path | Role | Request Body | Response | Error |
|--------|------|------|--------------|----------|-------|
| `GET` | `/manager/dashboard` | manager | — | `{ agents: number, visitsToday: number, ordersToday: number, revenueToday: number, pendingVisits: number, reportsSubmitted: number, geofenceRejects: number, completionPercent: number }` | — |
| `GET` | `/manager/live-agents` | manager | — | `{ agents: AgentLive[] }` (includes `lastCheckInAt`, `lastLocation`, `isOnline`) | — |
| `GET` | `/manager/agents` | distributor | `{ distributorId? }` | `{ agents: User[] }` (only agents under this distributor) | — |

### Uploads

| Method | Path | Role | Request Body | Response | Error |
|--------|------|------|--------------|----------|-------|
| `POST` | `/uploads/selfie` | agent | `multipart/form-data`: `selfie` file (max 5 MB, `image/*`) | `{ url: string }` (full URL to served file) | `413` >5MB, `415` non‑image |
| `GET` | `/uploads/selfies/:userId/:filename` | public | — | (binary image) | `404` not found |

### Health

| Method | Path | Role | Request Body | Response | Error |
|--------|------|------|--------------|----------|-------|
| `GET` | `/health` | any | — | `{ success: true, db: "connected", uptime: number, ver: string }` | — |

---

## WebSocket Events (Socket.IO)

The backend (`apps/api/src/lib/socket.ts`) initializes an authenticated Socket.IO server. On connection, the token is verified and the socket joins:

- `user:${user.id}`
- `distributor:${user.distributorId}`
- `managers:${user.distributorId}`

### Events emitted by the server

| Event | Payload | Rooms | Description |
|--------|---------|-------|-------------|
| `agent:checkin` | `{ visitId, shopId, agentId, location: [lng, lat], gpsAccuracyMeters, checkedInAt }` | `distributor:${distributorId}`, `managers:${distributorId}` | Sent when an agent checks in; triggers KPI updates and live‑map marker update. |
| `order:placed` | `{ orderId, agentId, shopId, totalAmount, placedAt }` | `distributor:${distributorId}`, `managers:${distributorId}` | Sent when a new order is created; triggers order‑list refresh and toast notification. |

### Client connection (Web)

```ts
// src/lib/socket.ts
import { io } from 'socket.io-client';

export function createSocket() {
  const token = getAccessToken(); // from AuthContext
  const socket = io(import.meta.env.VITE_API_URL, {
    auth: { token },       // sent as query param ?token=…
    transports: ['websocket'],
  });
  // On `agent:checkin` → update state, move marker, update KPI
  // On `order:placed` → show toast, refresh orders table
  return socket;
}
```

### Client connection (Mobile)

Same pattern in `apps/mobile/src/lib/socket.ts`, using the access token from AsyncStorage.

---

## Rate Limits

| Scope | Limit | Window |
|-------|-------|--------|
| **Auth endpoints** (`/auth/login`, `/auth/refresh`) | 10 requests / 15 min | per IP |
| **General API** | 300 requests / 15 min | per IP |
| **Socket.IO connection** | 1 persistent connection | indefinite |
| **Upload (`/uploads/selfie`)** | 5 requests / 15 min | per IP |

Rate‑limit headers are **not** currently sent; clients should handle `429` gracefully.

---

## Error Codes

| Code | HTTP | Meaning | Resolution |
|------|------|---------|------------|
| `ERR_VALIDATION` | 400 | Zod validation failed on body/query/param | Check request format; see individual endpoint docs |
| `ERR_GEOFENCE` | 400 | Shop not within `GEOFENCE_METERS` of provided location | Move closer; ensure GPS is accurate |
| `ERR_MOCK_LOCATION` | 400 | OS reported mocked location | Use real GPS; cannot bypass on production |
| `ERR_AUTH` | 401 | Missing or invalid access token | Re‑login, use `POST /auth/refresh` |
| `ERR_TOKEN_ROTATED` | 401 | Refresh token rotated (login/logout since last use) | Log in again to get fresh tokens |
| `ERR_FORBIDDEN` | 403 | Role check failed or distributor scoping violation | Ensure role matches; distributor users only see their own data |
| `ERR_NOT_FOUND` | 404 | Resource (visit, order, shop) not found or not owned | Verify ID; check role/distributor scope |
| `ERR_RATE_LIMIT` | 429 | Too many requests in window | Retry after window elapses |
| `ERR_UPLOAD` | 413 / 415 | File >5 MB or non‑image MIME type | Resize/compress image; use `< 5 MB, image/*` |
| `ERR_INTERNAL` | 500 | Unexpected server error | Check server logs (pino); contact support |

---