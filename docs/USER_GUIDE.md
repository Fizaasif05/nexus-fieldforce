# User Guide

## Who is this for?

Nexus FieldForce has three primary roles, each with a tailored experience:

- **Manager** (regional or area lead): Oversees agents, shops, routes, and orders across one or more distributors. Uses the web dashboard.
- **Agent** (field sales rep): Checks in at shops, creates orders, fills visit reports, follows assigned routes. Uses the mobile app.
- **Distributor** (umbrella over managers): Has a read‑only view of agents and shops within their distributor. Uses the web dashboard’s Distributor view.

---

## Getting Started

### Demo credentials (already seeded by `pnpm seed` in the API)

| Role | Email | Password |
|------|-------|----------|
| **Manager** | `manager@nexus.local` | `manager123` |
| **Agent** (any distributor) | `agent@nexus.local` | `agent123` |
| **Distributor** | `distributor@nexus.local` | `distributor123` |

### Platforms

- **Web**: open `https://<your-vercel-url>.vercel.app` in any modern browser (Chrome, Firefox, Safari).
- **Mobile**: Install Expo Go from the App Store or Play Store, then scan the QR code from `npx expo start` in the `apps/mobile` directory.

---

## For Managers

### 1. Logging in

1. Open the web URL in your browser.
2. Click **Login**.
3. Enter `manager@nexus.local` and `manager123`.
4. You are redirected to the **Dashboard**.

### 2. Understanding the Dashboard

The dashboard is the manager’s command centre. Key elements:

- **KPI cards (top row)**:
  - **Active agents**: Number of agents with recent check‑ins.
  - **Visits (done/planned)**: `visitsDone / visitsPlanned` for today.
  - **Orders today**: Total count of orders placed today.
  - **Total revenue**: Server‑calculated revenue from today’s orders (currency units).
  - **Pending visits**: Count of shops where the agent has not yet checked in.
  - **Reports submitted**: Number of visit reports submitted today.
  - **Geofence rejects**: Number of check‑ins that failed the 100 m radius check.
  - **Completion %**: `(visitsDone / visitsPlanned) * 100`, rounded.
- **Live‑agents map**: Below the KPIs, a real‑time map shows agent locations (Socket.IO driven). Markers are violet; a heat‑map gradient runs violet → pink → amber based on order density.
- **Recent activity**: A list of the last 10 agent check‑ins (name, shop, time).
- **Greeting**: Time‑based (“Good morning, Manager Smith”).

### 3. Adding a shop

1. In the left navigation, click **Shops**.
2. Click **Add shop**.
3. Fill in:
   - **Name**: e.g. `QuickMart - Main St`
   - **Address**: e.g. `123 Main St, Springfield`
   - **Latitude**: decimal number (e.g. `32.78`).
   - **Longitude**: decimal number (e.g. `-96.77`).
   - **Contact person** (optional): e.g. `Jane Smith`
   - **Phone** (optional): e.g. `+1-555-0198`
4. Click **Save**.
   - The shop appears in the table with a **2dsphere**‑enabled marker on the map.
   - Only managers/distributors with the same `distributorId` can see the shop.

### 4. Creating a route

1. Click **Routes** in the left navigation.
2. Click **Create route**.
3. Fill in:
   - **Date**: Select today’s date or a future date (`YYYY‑MM‑DD`).
   - **Agent**: Choose an agent from the dropdown (only agents under the same distributor).
   - **Shops**: Check the shops you want to include in the route. You can reorder them by drag‑drop (or the UI will sort by distance from the agent’s current position).
4. Click **Create**.
   - The route appears in the routes list. Each stop has a status badge: `pending`, `in_progress`, `visited`, or `cancelled`.

### 5. Viewing agents on the live map

1. Click **Live agents** in the left navigation.
2. The map loads with current agent locations (Socket.IO driven).
   - **Violet marker**: Agent is online and has checked in within the last 5 minutes.
   - **Heat‑map**: Violet → pink → amber gradient shows order density in recent hours.
3. Click any marker to see a popup with the agent’s name, last check‑in time, and distributor.

### 6. Viewing and downloading visit reports (PDF)

1. Click **Visits** in the left navigation.
2. The table lists all visits with columns: Agent, Shop, Check‑in time, Status, **Download PDF**.
3. Click **Download PDF** next to any visit.
   - The system generates a PDF using Puppeteer (includes: check‑in time, shop name, GPS coordinates, outcome, interest level, notes, next action).
   - The PDF downloads automatically.

### 7. Exporting orders to Excel

1. Click **Orders** in the left navigation.
2. The table lists all orders with columns: Order ID, Agent, Shop, Items, Total, Placed, **Export to Excel**.
3. Click **Export to Excel**.
   - An `.xlsx` file downloads with columns: Order, Agent, Items (SKU/Name/Qty/Unit Price), Total Amount, Placed Date, Status.

### 8. Viewing system settings

1. Click **Settings** in the left navigation.
2. **Profile info**: Read‑only display of manager name, email, role.
3. **System health**: Dots indicate API status (`online`/`unavailable`), DB connection (`connected`/`disconnected`), auth mode (`access token active`/`no access token`).
4. **Notifications**: Toggle **Email alerts on new orders** and **SMS alerts for geofence rejections** (these are feature flags; in the demo they do not send real email/SMS but the UI reflects the state).

---

## For Field Agents

### 1. Logging in

1. Open the Expo Go app on your phone.
2. Tap **Login**.
3. Enter `agent@nexus.local` and `agent123`.
4. You are taken to the **Home screen**.

### 2. Seeing today’s route

1. On the Home screen, **Route progress** ring appears (violet → cyan gradient).
2. The ring shows how many of today’s stops have been checked in (`done/total`).
3. Below the ring, the text **“Live progress for today’s assigned route.”** appears if a route is assigned; otherwise **“No route assigned for today.”**

### 3. Checking in at a shop

1. Tap **Check‑in** on the Home screen (or open the **Route** screen and tap a stop).
2. The app requests GPS permission; allow it.
3. Your current location is sent to the server; the server checks if the shop is within **100 m** of your location.
4. **If within radius**: The check‑in succeeds. The shop’s status on the route changes to `visited`; the KPI “Pending visits” decreases; a Socket.IO event `agent:checkin` fires, and the manager’s live‑map updates.
5. **If outside radius**: You get an error: `"Outside allowed check‑in radius"`. Move closer to the shop and try again.
6. **If mock location is detected**: The app detects that the GPS reports `mocked: true` and aborts the check‑in with the error: `"Mock location detected. Check‑in blocked."`.

### 4. Taking the check‑in selfie

After a successful check‑in:

1. The app prompts: **"Take a selfie?"**.
2. Tap **Take selfie** → the camera opens (Expo Camera).
3. Take a picture and use the check‑mark to confirm.
4. The selfie is uploaded to the server (max 5 MB, image/* only) and stored at a URL like:
   `https://<your-backend>/uploads/selfies/<agentId>/<filename>.jpg`.
5. The selfie URL is stored in the Visit record.

### 5. Booking an order

1. On the Home or Route screen, tap **Orders** (or the **+** button).
2. You see a list of shops under your distributor.
3. Tap a shop to select it.
4. Add items:
   - **SKU**: e.g. `SKU-123`
   - **Name**: e.g. `Wireless Headphones`
   - **Qty**: e.g. `2`
   - **Unit price**: e.g. `49.99`
   - Tap **+ Add item** to add more lines.
5. When finished, tap **Place order**.
   - The server calculates the total amount (sum of `qty * unitPrice`) and creates the Order record.
   - A toast appears: `"Order placed. Total: $<total>."`.
   - Socket.IO emits `order:placed`; the manager’s dashboard KPI "Orders today" increments, and the mobile orders list refreshes.
6. You can view the order in the **My orders** screen.

### 6. Filling a visit report

1. After a successful check‑in, a floating action button **Submit report** appears (or tap the report icon).
2. The report screen has three sections:
   - **Outcome**: Pill selection — `completed`, `partial`, `abandoned`.
   - **Interest level**: Pill selection — `high`, `medium`, `low`.
   - **Stock status**: Pill selection — `good`, `out of stock`, `N/A`.
   - **Competitor activity**: Pill selection — `none`, `observed`, `high`.
   - **Discussion summary**: Free‑text field (e.g. `"Discussed new product line. Manager to send samples."`).
   - **Owner feedback**: Free‑text field.
   - **Next action**: Pill selection — `follow‑up quote`, `reschedule visit`, `no action`.
   - **Next action date**: Date picker (optional).
3. Tap **Submit**.
   - The report is saved via `POST /visits/:id/report`.
   - The manager can later download a PDF that includes all report fields.

### 7. What happens when you’re offline?

- If you lose internet connectivity while filling a report or checking in, the action is **queued** locally in MMKV storage.
- A **connection indicator** appears at the top of the home screen (`Online`/`Offline`).
- When connectivity is restored, the `syncQueue()` function automatically processes:
  - **Check‑ins**: `POST /visits/checkin` + optional `POST /uploads/selfie`.
  - **Orders**: `POST /orders`.
- A toast confirms: `"No connection. Check‑in saved offline and will sync automatically."`.

### 8. Quick Reorder from last order

1. On the **Orders** screen, scroll to the bottom.
2. Tap **Reorder last order**.
3. The app fetches your most recent order, pre‑fills the items, and you can edit quantities or remove items.
4. Tap **Place order** to submit the re‑order.

---

## For Distributors

The distributor view is read‑only and accessible via the **Distributor** link in the left navigation (visible to users with `role: 'distributor'`).

- **Agent list**: Table of all agents in this distributor, with columns: Name, Email, Role, Check‑ins (last 7 days), Total orders (last 30 days), Revenue generated.
- **Shop list**: Table of all shops in this distributor, with columns: Name, Address, Active status, Total visits (last 30 days).
- **No editing controls** are shown; all data is scoped by the distributor’s `distributorId` in the database.

---

## FAQ

| Question | Answer |
|----------|--------|
| **What if I’m outside 100 m when I try to check in?** | The check‑in is rejected. Move within 100 m of the shop (as reported by GPS) and try again. |
| **What if I have no internet connection?** | Your action (check‑in or report) is saved locally and automatically synced when you’re back online. A banner at the top of the home screen indicates `Online`/`Offline`. |
| **Can I change my password?** | Password management is not exposed in v1; managers create users via `POST /users` with a new password. |
| **How do I reorder my last order?** | On the Agent home screen, tap **Reorder last order**; the items from your most recent order are pre‑filled for you to edit and place. |
| **Can I use Google Maps instead of OpenStreetMap?** | The mobile app currently uses OpenStreetMap (no API key required). To use Google Maps, add `EXPO_PUBLIC_GOOGLE_MAPS_KEY` to your `.env` and update the MapView component — this is not enabled in the default demo. |
| **How do I reset my account / delete my data?** | Contact a manager; only a manager (or an admin) can delete a user via `DELETE /users/:id`. |
| **The check‑in selfie upload fails** | Ensure the image is ≤5 MB and in `image/*` format (JPEG, PNG). The server rejects larger or non‑image files. |

---

## Tips & Tricks

- **Dark mode**: The web dashboard and mobile app both support a light/dark toggle (top‑right corner on web; in the Expo Go settings on mobile). The Cosmic Nebula colors invert slightly in dark mode but remain readable.
- **PWA install**: On the web, click the "Install" button (or `Ctrl+S` / Cmd+S in some browsers) to install Nexus FieldForce as a progressive web app on your desktop or phone home screen.
- **Shortcut**: Press `Ctrl+K` (Windows) or `Cmd+K` (macOS) anywhere on the web dashboard to open the **Command Palette** and quickly jump to any page (Dashboard, Orders, Live agents, etc.).
- **Refresh**: The KPI cards and live‑map auto‑refresh every 30 seconds via React Query. If you make a change (e.g., check‑in, create order) and don’t see it update immediately, wait a moment or manually pull down to refresh.
- **Bug report**: If something seems off, take a screenshot and send it to the team with the URL of the page and what you were doing. The UI logs (pino) capture request IDs that help debug.