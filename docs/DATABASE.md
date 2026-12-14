# Database

## Database Overview

- **Platform**: MongoDB Atlas (cloud, M0/M2/M5 free tiers supported)
- **ODM**: Mongoose v8, schema definitions in `apps/api/src/models/`
- **Collections**: 7 active collections + AuditLog with TTL index
- **Connection**: `MONGODB_URI` env var (`.env` in `apps/api/`)
- **Indexes**: Strategically placed for geofencing, uniqueness, and query performance

---

## Collections

### User

| Field | Type | Description | Required? |
|-------|------|-----------|-----------|
| `_id` | ObjectId | Primary key | — |
| `name` | String | Full name | Yes |
| `email` | String | Unique email, lowercase | Yes |
| `phone` | String | Optional contact number | No |
| `passwordHash` | String | Bcrypt hash, **`select: false`** by default | Yes |
| `role` | Enum `['agent','manager','distributor']` | RBAC foundation | Yes |
| `distributorId` | ObjectId \| null | Link to Distributor (null for managers/agents) | No |
| `isActive` | Boolean | Account status | Yes (default: `true`) |
| `lastLoginAt` | Date | Auto‑updated on login | Yes |
| `tokenVersion` | Number | Rotated on every login/logout to invalidate stale tokens | Yes |

**Indexes**: `{ email: 1 }` (unique), `{ role: 1, isActive: 1 }`, `{ distributorId: 1 }` (sparse)

**Example document**:

```json
{
  "_id": {"$oid":"65a1b2c3d4e5f6a7b8c9d0e1"},
  "name": "John Doe",
  "email": "john@nexus.local",
  "phone": "+1-555-0123",
  "passwordHash": "$2a$12$KsH...",
  "role": "agent",
  "distributorId": {"$oid":"65a1b2c3d4e5f6a7b8c9d0e2"},
  "isActive": true,
  "lastLoginAt": {"$date":"2025-12-01T10:23:45.000Z"},
  "tokenVersion": 5
}
```

---

### Shop

| Field | Type | Description | Required? |
|-------|------|-----------|-----------|
| `_id` | ObjectId | Primary key | — |
| `name` | String | Shop name | Yes |
| `address` | String | Human‑readable address | Yes |
| `location` | GeoJSON `Point [lng, lat]` | **2dsphere indexed** — used for geofence `$near` queries | Yes |
| `distributorId` | ObjectId | Links shop to a distributor; **required** | Yes |
| `contactPerson` | String | Name of person to contact | No |
| `phone` | String | Contact phone number | No |
| `isActive` | Boolean | Shop active status | Yes (default: `true`) |

**Indexes**: `{ location: "2dsphere" }` (geospatial), `{ distributorId: 1 }`, `{ isActive: 1 }`

**Example document**:

```json
{
  "_id": {"$oid":"65a1b2c3d4e5f6a7b8c9d0e3"},
  "name": "QuickMart - Main St",
  "address": "123 Main Street, Springfield",
  "location": {"type":"Point","coordinates":[-96.77,32.78]},
  "distributorId": {"$oid":"65a1b2c3d4e5f6a7b8c9d0e2"},
  "contactPerson": "Jane Smith",
  "phone": "+1-555-0198",
  "isActive": true
}
```

---

### Route

| Field | Type | Description | Required? |
|-------|------|-----------|-----------|
| `_id` | ObjectId | Primary key | — |
| `agentId` | ObjectId | Link to User (agent) | Yes |
| `date` | String (`YYYY‑MM‑DD`) | The day this route is active | Yes |
| `stops` | Array `{[shopId, order, status]}` | Ordered list of shop visits | Yes |
| `status` | Enum `['planned','in_progress','completed','cancelled']` | Route lifecycle | Yes (default: `planned`) |
| `distributorId` | ObjectId | Link to Distributor (from agent’s distributor) | Yes |

**Indexes**: `{ agentId: 1, date: 1 }` (unique to prevent duplicate routes for same agent+date), `{ status: 1 }`

**Example document**:

```json
{
  "_id": {"$oid":"65a1b2c3d4e5f6a7b8c9d0e4"},
  "agentId": {"$oid":"65a1b2c3d4e5f6a7b8c9d0e1"},
  "date": "2025-12-05",
  "stops": [
    {"shopId":{"$oid":"65a1b2c3d4e5f6a7b8c9d0e3"}, "order": 1, "status": "pending"},
    {"shopId":{"$oid":"65a1b2c3d4e5f6a7b8c9d0e5"}, "order": 2, "status": "pending"}
  ],
  "status": "planned",
  "distributorId": {"$oid":"65a1b2c3d4e5f6a7b8c9d0e2"}
}
```

---

### Visit

| Field | Type | Description | Required? |
|-------|------|-----------|-----------|
| `_id` | ObjectId | Primary key | — |
| `agentId` | ObjectId | Link to User (agent) | Yes |
| `shopId` | ObjectId | Link to Shop | Yes |
| `routeId` | ObjectId \| null | Link to Route (optional) | No |
| `distributorId` | ObjectId | Link to Distributor | Yes |
| `checkInAt` | Date | Timestamp of check‑in | Yes |
| `checkInLocation` | GeoJSON `Point` | **2dsphere indexed** — the GPS coordinates at check‑in | Yes |
| `checkOutAt` | Date \| null | Timestamp of check‑out (if applicable) | No |
| `selfieUrl` | String | URL of uploaded selfie (S3‑like path) | No |
| `gpsAccuracyMeters` | Number | GPS accuracy from device | Yes |
| `isMockLocation` | Boolean | Set `true` if OS reports mocked location | Yes (default: `false`) |
| `deviceInfo` | String | e.g. `"expo-mobile"` | Yes |

**Indexes**: `{ agentId: 1, shopId: 1 }` (compound), `{ checkInLocation: "2dsphere" }` (geofence), `{ routeId: 1 }`

**Example document**:

```json
{
  "_id": {"$oid":"65a1b2c3d4e5f6a7b8c9d0e5"},
  "agentId": {"$oid":"65a1b2c3d4e5f6a7b8c9d0e1"},
  "shopId": {"$oid":"65a1b2c3d4e5f6a7b8c9d0e3"},
  "routeId": {"$oid":"65a1b2c3d4e5f6a7b8c9d0e4"},
  "distributorId": {"$oid":"65a1b2c3d4e5f6a7b8c9d0e2"},
  "checkInAt": {"$date":"2025-12-05T14:32:11.000Z"},
  "checkInLocation": {"type":"Point","coordinates":[-96.775,32.782]},
  "checkOutAt": null,
  "selfieUrl": "https://s3.example.com/selfies/65a1b2c3d4e5f6a7b8c9d0e1/selfie-1.jpg",
  "gpsAccuracyMeters": 8,
  "isMockLocation": false,
  "deviceInfo": "expo-mobile"
}
```

---

### VisitReport

| Field | Type | Description | Required? |
|-------|------|-----------|-----------|
| `_id` | ObjectId | Primary key | — |
| `visitId` | ObjectId | **Unique** link to Visit | Yes |
| `agentId` | ObjectId | Link to User (agent) | Yes |
| `shopId` | ObjectId | Link to Shop | Yes |
| `distributorId` | ObjectId | Link to Distributor | Yes |
| `outcome` | String | e.g. `"completed","partial","abandoned"` | Yes |
| `interestLevel` | String | e.g. `"high","medium","low"` | Yes |
| `stockStatus` | String | e.g. `"good","out of stock","N/A"` | Yes |
| `competitorActivity` | String | e.g. `"none","observed","high"` | Yes |
| `discussionSummary` | String | Free‑form notes | Yes |
| `ownerFeedback` | String | Free‑form notes | Yes |
| `nextAction` | String | e.g. `"follow‑up quote","reschedule visit"` | Yes |
| `nextActionDate` | Date \| null | When next action is planned | No |
| `orderId` | ObjectId \| null | Link to associated Order (if any) | No |

**Indexes**: `{ visitId: 1 }` (unique), `{ agentId: 1 }`, `{ shopId: 1 }`

**Example document**:

```json
{
  "_id": {"$oid":"65a1b2c3d4e5f6a7b8c9d0e6"},
  "visitId": {"$oid":"65a1b2c3d4e5f6a7b8c9d0e5"},
  "agentId": {"$oid":"65a1b2c3d4e5f6a7b8c9d0e1"},
  "shopId": {"$oid":"65a1b2c3d4e5f6a7b8c9d0e3"},
  "distributorId": {"$oid":"65a1b2c3d4e5f6a7b8c9d0e2"},
  "outcome": "completed",
  "interestLevel": "high",
  "stockStatus": "good",
  "competitorActivity": "none",
  "discussionSummary": "Agent discussed new product line with manager. Positive response.",
  "ownerFeedback": "Manager to send sample shipment by Friday.",
  "nextAction": "follow‑up quote",
  "nextActionDate": {"$date":"2025-12-12T09:00:00.000Z"},
  "orderId": null
}
```

---

### Order

| Field | Type | Description | Required? |
|-------|------|-----------|-----------|
| `_id` | ObjectId | Primary key | — |
| `visitId` | ObjectId | Link to Visit | Yes |
| `shopId` | ObjectId | Link to Shop | Yes |
| `agentId` | ObjectId | Link to User (agent) | Yes |
| `distributorId` | ObjectId | Link to Distributor | Yes |
| `items` | Array `{[sku, name, qty, unitPrice]}` | Line‑items | Yes |
| `totalAmount` | Number | Server‑calculated total (currency units) | Yes |
| `status` | Enum `['placed','confirmed','cancelled']` | Order lifecycle | Yes (default: `placed`) |
| `placedAt` | Date | Timestamp of order creation | Yes |

**Indexes**: `{ visitId: 1 }`, `{ shopId: 1, status: 1 }`, `{ agentId: 1, status: 1 }`

**Example document**:

```json
{
  "_id": {"$oid":"65a1b2c3d4e5f6a7b8c9d0e7"},
  "visitId": {"$oid":"65a1b2c3d4e5f6a7b8c9d0e5"},
  "shopId": {"$oid":"65a1b2c3d4e5f6a7b8c9d0e3"},
  "agentId": {"$oid":"65a1b2c3d4e5f6a7b8c9d0e1"},
  "distributorId": {"$oid":"65a1b2c3d4e5f6a7b8c9d0e2"},
  "items": [
    {"sku":"SKU-123","name":"Wireless Headphones","qty":2,"unitPrice":49.99},
    {"sku":"SKU-456","name":"Charging Cable","qty":1,"unitPrice":19.99}
  ],
  "totalAmount": 119.97,
  "status": "placed",
  "placedAt": {"$date":"2025-12-05T14:38:22.000Z"}
}
```

---

### AuditLog

| Field | Type | Description | Required? |
|-------|------|-----------|-----------|
| `_id` | ObjectId | Primary key | — |
| `actorId` | ObjectId | Link to User (who performed the action) | Yes |
| `actorRole` | Enum `['agent','manager','distributor']` | Role of actor | Yes |
| `action` | String | e.g. `"login","checkin","order_placed","report_submitted"` | Yes |
| `entityType` | String | e.g. `"visit","order","shop"` | Yes |
| `entityId` | ObjectId | The ID of the entity affected | Yes |
| `distributorId` | ObjectId | Distributor scope of the action | Yes |
| `meta` | JSON‑compatible | Free‑form extra data (e.g. `{"ip":"1.2.3.4"}`) | No |
| `ip` | String | Client IP address | Yes |
| `userAgent` | String | HTTP user‑agent string | Yes |

**Indexes**: `{ actorId: 1, action: 1 }`, `{ createdAt: 1 }`

**TTL Index**: `{ createdAt: 1 }` **expireAfterSeconds: 7776000** (90 days) — automatically purges old audit entries.

**Example document**:

```json
{
  "_id": {"$oid":"65a1b2c3d4e5f6a7b8c9d0e8"},
  "actorId": {"$oid":"65a1b2c3d4e5f6a7b8c9d0e1"},
  "actorRole": "agent",
  "action": "checkin",
  "entityType": "visit",
  "entityId": {"$oid":"65a1b2c3d4e5f6a7b8c9d0e5"},
  "distributorId": {"$oid":"65a1b2c3d4e5f6a7b8c9d0e2"},
  "meta": {"ip":"192.168.1.42","location":"Springfield"},
  "ip": "192.168.1.42",
  "userAgent": "ExpoGo/51.0.0 iOS 17.0",
  "createdAt": {"$date":"2025-12-05T14:39:12.000Z"}
}
```

---

## Relationships (ERD)

```mermaid
erDiagram
    USER ||--|{ DISTRIBUTOR : "oversees"
    USER ||--|{ SHOP : "belongs to"
    USER ||--|{ ROUTE : "assigned to"
    USER ||--|{ ORDER : "places"
    USER ||--|{ VISIT : "checks in at"
    USER ||--|{ VISITREPORT : "submits"
    USER ||--|{ AUDITLOG : "recorded in"
    
    SHOP ||--|{ ROUTE : "visited via"
    SHOP ||--|{ ORDER : "ordered from"
    SHOP ||--|{ VISIT : "checked in at"
    SHOP ||--|{ VISITREPORT : "report for"
    SHOP ||--|{ AUDITLOG : "audited for"
    
    DISTRIBUTOR ||--|{ USER : "has agents"
    DISTRIBUTOR ||--|{ SHOP : "owns"
    DISTRIBUTOR ||--|{ ROUTE : "routes under"
    DISTRIBUTOR ||--|{ VISIT : "visits under"
    DISTRIBUTOR ||--|{ VISITREPORT : "reports under"
    DISTRIBUTOR ||--|{ AUDITLOG : "logged for"
```

---

## Indexes Explained

| Collection | Index | Purpose |
|------------|-------|---------|
| **User** | `{ email: 1 }` (unique) | Prevent duplicate accounts; login lookup |
| **User** | `{ role: 1, isActive: 1 }` | RBAC filtering (e.g. `findAgentsInDistributor`) |
| **User** | `{ distributorId: 1 }` (sparse) | Scope queries to a single distributor |
| **Shop** | `{ location: "2dsphere" }` | Geofence `$near` queries for check‑in validation |
| **Shop** | `{ distributorId: 1 }` | Distributor‑scoped shop listing |
| **Route** | `{ agentId: 1, date: 1 }` (unique) | One route per agent per day |
| **Visit** | `{ checkInLocation: "2dsphere" }` | Server‑side geofence `$near` (100 m) |
| **Visit** | `{ agentId: 1, shopId: 1 }` | Compound query for a specific agent‑shop pair |
| **VisitReport** | `{ visitId: 1 }` (unique) | One report per visit |
| **Order** | `{ visitId: 1 }` | Order‑to‑visit linkage |
| **AuditLog** | `{ createdAt: 1 }` TTL | Auto‑purge after 90 days |

---

## Migrations & Seed Data

### Seed script (`apps/api/src/scripts/seed.ts`)

Creates the default manager from env vars:

| Env var | Description |
|---------|-------------|
| `SEED_MANAGER_EMAIL` | e.g. `manager@nexus.local` |
| `SEED_MANAGER_PASSWORD` | plain‑text; hashed with bcryptjs cost 12 |
| `SEED_MANAGER_NAME` | e.g. `Manager One` |

The script runs: `pnpm seed` (executes `tsx src/scripts/seed.ts`). It connects to MongoDB using `MONGODB_URI`, creates a User with `role: 'manager'`, and sets the password hash. No other seed data is shipped; shops, routes, and agents are created via the API or UI.

---