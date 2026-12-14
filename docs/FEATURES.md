# Features

## Feature Matrix

| Feature | Manager | Agent | Distributor | Status |
|---------|---------|-------|-------------|--------|
| **Dashboard KPI cards** | ✅ (active agents, visits, orders, revenue, pending, reports, geofence rejects, completion %) | ❌ | ❌ | Shipped |
| **Live‑agents map** | ✅ (Socket.IO driven, heat‑map) | ✅ (own marker visible) | ❌ | Shipped |
| **Routes management** | ✅ (create, view, delete routes with stop validation) | ✅ (view own route for today) | ❌ | Shipped |
| **Shops catalogue** | ✅ (add with GeoJSON location, view nearby) | ❌ (read‑only list) | ❌ (scope) | Shipped |
| **Orders & exports** | ✅ (table, Excel export, PDF reports) | ✅ (create, my orders, reorder, quick survey) | ❌ | Shipped |
| **Status badges** | ✅ (placed, confirmed, cancelled, pending) | ✅ (same set) | ❌ | Shipped |
| **Settings / system health** | ✅ (profile, dots, notification toggles) | ❌ | ❌ | Shipped |
| **Auth flow** (login, refresh, logout) | ✅ | ✅ | ✅ | Shipped |
| **100 m geofence check‑in** | ✅ (monitor pending visits) | ✅ (GPS + server validate) | ❌ | Shipped |
| **Offline‑first queue** | ❌ (monitor sync status) | ✅ (MMKV queue + NetInfo) | ❌ | Shipped |
| **Socket.IO real‑time** | ✅ (live map, toast on order:placed) | ✅ (marker update, toast) | ❌ | Shipped |
| **Cosmic Nebula theme** (violet/cyan gradient) | ✅ (consistent across UI) | ✅ (progress ring, badges, button) | ✅ (sidebar, tab bar) | Shipped |
| **Command Palette (Ctrl+K)** | ✅ | ❌ | ❌ | Shipped |
| **Distributor‑scoped data** | ✅ (view across distros) | ❌ (own data only) | ✅ (own agents/shops) | Shipped |
| **PDF visit report** | ✅ (download from Visits page) | ✅ (view in /report/[id]) | ❌ | Shipped |
| **Agent quick survey** after check‑in | ❌ (feature flag, not in demo) | ❌ (not in demo) | ❌ | Planned |

---

## Manager Features

- **KPI dashboard**: Real‑time cards (active agents, visits, orders, revenue, pending visits, geofence rejects, completion %) with 30‑second auto‑refresh via React Query.
- **Live‑agents map**: Violet markers with Socket.IO‑driven updates; heat‑map gradient (violet → pink → amber) shows order density.
- **Route creation**: Date picker, agent selector, checkbox shop selection; UI validates that stops are in a logical order.
- **Shop management**: Add shops with name, address, latitude/longitude (2dsphere index); view shops in a table; nearby shops search.
- **Orders & reports**: Table of all orders with Agent, Shop, Items, Total, Placed date, Status; **Export to Excel**; **PDF visit‑report download**.
- **Settings**: Profile (read‑only), system‑health dots (API/DB/auth), notification toggles (email/SMS alerts).
- **Status badges**: Colored pills for order/visit status (placed = violet, confirmed = cyan, cancelled = rose, pending = amber).
- **Distributor scope**: Managers see agents and shops across all distributors; distributor users are scoped to their own.

---

## Agent Features

- **Home screen**: Route progress ring (violet → cyan gradient showing `done/total`); “Nearest” badge; check‑in button (`gradientPrimary`); quick reorder.
- **Route screen**: Today’s route on OpenStreetMap; 100 m geofence with server validation; mock‑location blocking; selfie capture; circle markers for geofence radius; polyline for route path.
- **Order creation**: Select shop, add items (SKU/Name/Qty/Unit price), place order (server calculates total); toast confirmation; Socket.IO `order:placed` event.
- **Visit reports**: Quick report with chips (outcome, interest, stock, competitor) + emojis + free‑text discussion summary + owner feedback + next action + next action date; full report at `/report/[visitId]`.
- **Offline queue**: Actions queue locally (MMKV) and auto‑sync when back online; connection indicator (Online/Offline).
- **Progress ring**: `gradientPrimary` (violet → cyan); “Nearest” badge = accent cyan.
- **Bottom tab bar**: Active tab = primary violet; inactive = muted.
- **Status pills**: placed = violet, confirmed = cyan, cancelled = rose, pending = amber.

---

## Distributor Features

- **Read‑only agent list**: Table with name, email, role, recent check‑ins, total orders, revenue.
- **Read‑only shop list**: Table with name, address, active status, total visits.
- **Scope**: Only sees data belonging to its own `distributorId`; no editing controls.

---

## System Features

- **Authentication**: JWT access token (15 min, `Authorization: Bearer`) + refresh token (7 d, HTTP‑only cookie `nff_refresh`) with tokenVersion rotation.
- **Role‑based access**: `requireRole` middleware on every endpoint; distributor scoping via `distributorId`.
- **Geofencing**: Server‑side `$near` query (2dsphere index), 100 m default; mock‑location detection on mobile.
- **Offline‑first**: MMKV‑backed queue, NetInfo listener, auto‑sync on reconnection.
- **Real‑time**: Socket.IO rooms per user/distributor; events `agent:checkin`, `order:placed`.
- **Audit trail**: `AuditLog` collection with TTL 90 days; every state change (login, checkin, order_placed, report_submitted) is recorded.
- **Rate limiting**: 10 auth attempts / 15 min, 300 general requests / 15 min per IP.
- **Security headers**: Helmet, CORS whitelist, `xss‑clean`, `mongo‑sanitize`.
- **File upload**: Multer, 5 MB max, `image/*` only.
- **Environment‑based config**: All secrets via `.env`; never committed.

---

## Creative/Standout Features

| Feature | Brief Explanation |
|---------|-------------------|
| **100 m geofencing with server‑side validation** | The client GPS is never trusted; the server runs a `$near` query against the shop’s GeoJSON location. If the shop is outside the radius, the check‑in is rejected outright. |
| **Heatmap for sales zones** | A gradient (violet → pink → amber) visualises order density on the live‑agents map, giving managers an at‑a‑glance view of high‑traffic areas. |
| **Smart visit report (chips + emojis)** | Instead of a free‑text wall, the report uses pill‑selected outcomes, interest levels, stock status, competitor activity + a short discussion summary — faster to fill and easier for managers to scan. |
| **PDF report generation** | On demand, Puppeteer renders the visit data (check‑in time, shop, GPS, outcome, notes, next action) into a professional PDF that downloads instantly. |
| **Excel export** | The orders table can be exported to `.xlsx` with all line‑item details (SKU, name, qty, unit price, total) — useful for accounting or further analysis. |
| **Offline‑first sync** | All actions (check‑in, order, report) are queued in MMKV storage when offline and automatically synced when connectivity returns — no data loss even in poor network areas. |
| **Cosmic Nebula theme** (violet + cyan gradient) | A distinctive, premium colour identity used consistently across web, mobile, and shared design tokens — sets the app apart from the generic blue/green palettes common in CRUD apps. |
| **Command Palette (Ctrl+K)** | Quick navigation anywhere in the dashboard without using the sidebar — power‑user friendly. |
| **Next‑Best‑Shop sorting by distance** | When creating a route, shops are automatically sorted by GPS distance from the agent’s current position, ensuring the most efficient stop order. |
| **Quick Reorder from last order** | On the Agent Orders screen, one tap re‑creates the most recent order — saves time for repeat purchases. |