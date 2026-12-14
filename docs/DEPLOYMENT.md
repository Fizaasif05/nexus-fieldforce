# Deployment

## Deployment Overview

This section describes how to get Nexus FieldForce from a local development setup to production. The system is split across three platforms:

- **Frontend (Web)**: Deployed on **Vercel**
- **Backend (API)**: Deployed on **Render**
- **Database**: **MongoDB Atlas** (cloud)

Each component has its own environment‑variable configuration, and the CORS policy must correctly link the frontend and backend URLs.

---

## Prerequisites

Before beginning, ensure you have accounts and the CLI tools listed below:

| Service | Account | CLI / Tool |
|---------|---------|-----------|
| **Vercel** | GitHub/GitLab account | `vercel` CLI (optional, can use dashboard) |
| **Render** | GitHub/GitLab account | Dashboard (no CLI required for basic setup) |
| **MongoDB Atlas** | MongoDB account | Atlas UI or `mongosh`/`mongo` CLI |
| **Expo** | Expo account | `expo` CLI (`npm i -g expo-cli` or `pnpm add -D expo-cli`) |
| **Git** | Any Git host | `git` |

The source code is in a Git repository; all deployment steps assume the repo is pushed to a remote (GitHub, GitLab, or Bitbucket).

---

## Step 1 — MongoDB Atlas Setup

1. **Create a cluster**
   - Go to [MongoDB Atlas](https://www.mongodb.com/atlas).
   - Click **New Project**, name it `Nexus-FieldForce`.
   - Choose the **Free M0 cluster** (shared clusters are fine for this project).
   - Choose a cloud provider (AWS, GCP, or Azure — all work for the free tier).
   - Select a region close to your users (e.g., `US East (N. Virginia)`).

2. **Create a Database User**
   - In the left navigation, click **Database → Users → Add a Database User**.
   - Choose **Manual authentication**.
   - Username: `nff_user`
   - Password: generate a strong password (store in env var; do not reuse).
   - Role: `Read Write to any database`.

3. **Whitelist the IP address**
   - In **Database → Network Access**, click **Add IP Address**.
   - Add `0.0.0.0/0` (allows connections from anywhere; for tighter security, add the specific IP of your backend server, but for simplicity the demo uses `0.0.0.0/0`).
   - Click **Confirm**.

4. **Get the connection string**
   - Click **Database → Connect**.
   - Choose "Connect your application".
   - Copy the **mongodb+srv://** URI.
   - **Important**: URL‑encode the password (replace `:` with `%3A`, `/` with `%2F`, `@` with `%40`).
   - Example final URI:
     ```
     mongodb+srv://nff_user:%3Cencoded_password%3E@cluster0.xyz.mongodb.net/nff
     ```

5. **Add the env var**
   - In the Atlas UI, click **Environment Variables** and add:
     - `MONGODB_URI` = the full URI above
   - This value will be pasted into the Render service env vars later.

---

## Step 2 — Backend on Render

1. **Create a new Web Service**
   - Go to [Render](https://render.com) and click **New → Web Service**.
   - Connect your GitHub/GitLab repository.
   - **Name**: `nexus-fieldforce-api` (or any name).
   - **Root Directory**: `apps/api` (this tells Render to build the API package).
   - **Environment**: `Node.js`.
   - **Build Command**: `pnpm build` (runs `tsc -p tsconfig.json` in `apps/api`).
   - **Start Command**: `node dist/server.js` (runs the compiled Express server).
   - **Node version**: `20` (or the latest LTS available).

2. **Add Environment Variables**
   In the **Environment** section, add the following vars (copy from `apps/api/.env.example` and fill as described):

   | Variable | Value / Description |
   |----------|--------------------|
   | `MONGODB_URI` | The URI you got from MongoDB Atlas (step 1). |
   | `JWT_ACCESS_SECRET` | A strong random string, at least 32 chars. Example: `openssl rand -hex 32`. |
   | `JWT_REFRESH_SECRET` | Another strong random string, at least 32 chars. |
   | `JWT_ACCESS_EXPIRES_IN` | `15m` (default; can override). |
   | `JWT_REFRESH_EXPIRES_IN` | `7d` (default). |
   | `CORS_ORIGINS` | `https://<your‑vercel‑url>.vercel.app` (replace `<your‑vercel‑url>` with the actual Vercel subdomain once deployed; during dev you can use `http://localhost:5173,http://localhost:8081`). |
   | `GEOFENCE_METERS` | `100` (default). |
   | `BYPASS_GEOFENCE` | Leave empty (default `false`). **Never set to `true` in production.** |
   | `NODE_ENV` | `production`. |

3. **Deploy**
   - Click **Create Web Service**.
   - Render will run the build command; if it succeeds, the service will start.
   - View the **Logs** tab to ensure no errors (especially `MONGODB_URI` connection).
   - Once running, note the **Render URL**, e.g. `https://nexus-fieldforce-api.onrender.com`.

---

## Step 3 — Frontend on Vercel

1. **Create a new Vercel Project**
   - Go to [Vercel](https://vercel.com) and click **Add New → Project**.
   - Import your GitHub/GitLab repository.
   - **Framework Preset**: `Vite`.
   - **Root Directory**: `apps/web` (tells Vercel to build the web package).
   - **Root Directory**: Leave blank if the repo root contains `package.json` at the top level; otherwise set to `apps/web`.

2. **Add Environment Variables**
   In the **Settings → Environment Variables** section, add:

   | Variable | Value |
   |----------|-------|
   | `VITE_API_URL` | `https://<your-render-api-url>.onrender.com` (replace with the actual Render URL from step 2). |
   | (Optional) `VITE_GOOGLE_MAPS_KEY` | If you decide to use Google Maps instead of OpenStreetMap. |
   | (Optional) `NODE_ENV` | `production`. |

3. **Deploy**
   - Click **Deploy**.
   - Vercel will run the `vite build` command in `apps/web`.
   - Once the build finishes, the **Preview** URL will be generated, e.g. `https://nexus-fieldforce.vercel.app`.
   - **Important**: After the first deploy, go back to **Render** and update the `CORS_ORIGINS` env var to include the Vercel URL (e.g. `https://nexus-fieldforce.vercel.app`). Redeploy the Render service (click **Deploy → Manual deploy**).

---

## Step 4 — CORS Configuration

The backend Render service must whitelist the Vercel frontend URL.

- In the Render service **Environment** vars, ensure `CORS_ORIGINS` contains the Vercel URL:
  ```
  CORS_ORIGINS=https://nexus-fieldforce.vercel.app
  ```
- If you are still developing locally, you can add both:
  ```
  CORS_ORIGINS=http://localhost:5173,https://nexus-fieldforce.vercel.app
  ```
- Without the correct `CORS_ORIGINS`, the browser will block all API calls with a **CORS error**.

---

## Step 5 — Mobile App Build (EAS)

Building the APK (or Expo Go preview) requires **Expo Application Services (EAS)**.

1. **Install the EAS CLI**
   ```bash
   npm i -g expo-cli   # or: pnpm add -D expo-cli
   ```

2. **Login to Expo**
   ```bash
   expo login
   ```

3. **Create `eas.json`** (in the root `apps/mobile/` or repo root, if you use `expo init` there):
   ```json
   {
     "projects": {
       "nexus-fieldforce": {
         "android": {
           "buildType": "apk",
           "gradle": {
             "version": "8.4"
           }
         },
         "ios": {
           "buildType": "simulator"
         }
       }
     },
     "build": {
       "development": {
         "extension": "debug",
         "env": {}
       },
       "preview": {
         "env": {}
       },
       "production": {
         "env": {}
       }
     }
   }
   ```

4. **Build the Android APK**
   ```bash
   cd apps/mobile
   eas build -p android --profile preview
   ```
   - The first build may take 10‑15 minutes.
   - EAS will provide a URL to download the `.apk` file.
   - You can also scan the Expo Go QR code for instant testing:
     ```bash
     npx expo start
     ```

5. **Update Expo env var** (optional)
   In the Expo project, you can set `EXPO_PUBLIC_API_URL` to the Render URL so the mobile app points to the same backend as the web app.

---

## Environment Variables Reference

| File | Variable | Required? | Description |
|--------|----------|-----------|-----------|
| **apps/api/.env** | `MONGODB_URI` | Yes | MongoDB Atlas connection string |
| | `JWT_ACCESS_SECRET` | Yes | Access‑token signing secret |
| | `JWT_REFRESH_SECRET` | Yes | Refresh‑token signing secret |
| | `JWT_ACCESS_EXPIRES_IN` | No | Default `15m` |
| | `JWT_REFRESH_EXPIRES_IN` | No | Default `7d` |
| | `CORS_ORIGINS` | No | Comma‑separated allowed origins |
| | `GEOFENCE_METERS` | No | Default `100` |
| | `BYPASS_GEOFENCE` | No | Set only for testing |
| **apps/web/.env** | `VITE_API_URL` | Yes | Backend API URL (https://…onrender.com) |
| | `NODE_ENV` | No | `production` in prod |
| **apps/mobile/.env** | `EXPO_PUBLIC_API_URL` | Yes | Same as `VITE_API_URL` |
| | `EXPO_PUBLIC_GOOGLE_MAPS_KEY` | No | If using Google Maps |
| | `GOOGLE_MAPS_API_KEY` | Same as above |

---

## Post‑Deployment Checklist

After all three services are up, run through these verification steps:

1. **Health check**: Visit `https://<render-api>.onrender.com/health`. Should return:
   ```json
   { "success": true, "db": "connected", "uptime": number, "ver": "x.x.x" }
   ```
2. **Manager login**: Go to `https://<vercel-url>.vercel.app/login` and sign in with the seed credentials:
   - `manager@nexus.local` / `manager123`
   - Verify the dashboard loads with KPI cards.
3. **Agent login**: On your phone (Expo Go), log in with:
   - `agent@nexus.local` / `agent123`
   - Verify the home screen appears with route progress ring.
4. **Check‑in**: From the agent app, open today’s route and tap **Check‑in** at a shop that is within 100 m of the reported GPS location. The visit should create successfully.
5. **Offline test** (optional): Turn off Wi‑Fi/ cellular, attempt a check‑in; the action should queue locally and auto‑sync when back online.
6. **PDF report**: From the manager dashboard, navigate to a visit and click **Download PDF**. The PDF should generate (uses Puppeteer) and download.
7. **Excel export**: On the Orders page, click **Export to Excel**; the `.xlsx` file should download with the correct columns.

If any step fails, consult the **Troubleshooting** section below.

---

## Troubleshooting

| Error | Likely Cause | Fix |
|-------|--------------|-----|
| `CORS error` in browser console | `CORS_ORIGINS` does not include the Vercel URL | Update Render `CORS_ORIGINS` env var; redeploy Render service |
| `MongoServerSelectionError: connect EHOSTUNREACH` | `MONGODB_URI` incorrect or Atlas IP whitelist too restrictive | Verify URI; add `0.0.0.0/0` in Atlas Network Access, or the Render server IP |
| `401 Unauthorized` on every API call | Access token expired or not sent; cookie not set | Log in again; ensure `withCredentials: true` on Axios instances; check `VITE_API_URL` |
| `Build failed: tsx not found` | Build command wrong | Use `pnpm build` (which runs `tsc`) not `tsx watch`; check `package.json` scripts |
| `App config error` on Expo start | `EXPO_PUBLIC_API_URL` mismatch or missing | Set `EXPO_PUBLIC_API_URL` in Expo project or `.env`; run `expo start --clear` |
| `Expo Go` shows white screen / app crashes | Missing `google-maps-react` or incorrect API key | If using OSM, ensure no Google‑related imports; or add valid `EXPO_PUBLIC_GOOGLE_MAPS_KEY` |
| **Render service sleeps** after 15 min | Render free tier auto‑sleep | Wake the service by visiting the health URL or sending a ping; acceptable cold‑start 30‑50 s |
| **MongoDB Atlas blocks connection** | IP not whitelisted or `MONGODB_URI` wrong | Add IP in Atlas; verify URI format and encoding |

---

## Free Tier Limits

| Service | Limit | Notes |
|---------|---------|-------|
| **Render** | Free tier web service sleeps after 15 min of inactivity; cold start 30‑50 s. | Keep the service alive by pinging `/health` occasionally or use a always‑on dyno (paid). |
| **MongoDB Atlas** | Free tier: 512 MB storage, 10 k documents, shared M0 cluster. | Sufficient for demo/poc; upgrade to a paid sharded cluster for production load. |
| **Vercel** | 100 GB bandwidth / month, unlimited deployments, 100 GB file storage. | More than enough for this project. |
| **Expo EAS** | Free tier: 30 min build minutes / month; paid plans available for more. | Adequate for occasional APK builds; upgrade for continuous CI. |

---