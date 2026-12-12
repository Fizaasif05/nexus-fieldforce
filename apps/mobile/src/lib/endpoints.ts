import { apiGet, apiPost, getAccessTokenMem, getBaseUrl, setAccessTokenMem } from "./api";
import { clearTokens, setTokens } from "./storage";

export type Role = "agent" | "manager" | "distributor";
export interface SessionUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: Role;
  distributorId: string | null;
  isActive: boolean;
}

export interface GeoPoint { type: "Point"; coordinates: [number, number]; }
export interface Shop { _id: string; name: string; address: string; location: GeoPoint; contactPerson?: string; phone?: string; }
export interface RouteStop { shopId: string | Shop; order: number; status: "pending" | "visited" | "skipped"; }
export interface RoutePlan { _id: string; agentId: string; date: string; status: string; stops: RouteStop[]; }
export interface OrderItem { sku: string; name: string; qty: number; unitPrice: number; }
export interface Order { _id: string; shopId: string; items: OrderItem[]; totalAmount: number; status: string; placedAt: string; }

export async function login(email: string, password: string): Promise<SessionUser> {
  const data = await apiPost<{ user: SessionUser; accessToken: string; refreshToken: string }>("/auth/login", { email, password });
  setAccessTokenMem(data.accessToken);
  await setTokens(data.accessToken, data.refreshToken);
  return data.user;
}

export async function fetchMe(): Promise<SessionUser> {
  const data = await apiGet<{ user: SessionUser }>("/me");
  return data.user;
}

export async function logout(): Promise<void> {
  try { await apiPost<{ loggedOut: boolean }>("/auth/logout"); } catch { /* local clear still happens */ }
  setAccessTokenMem(null);
  await clearTokens();
}

export function getTodayRoute(dateIso?: string) {
  return apiGet<{ route: RoutePlan | null }>("/routes/today", dateIso ? { date: dateIso } : undefined).then((d) => d.route);
}

export function listShops() {
  return apiGet<{ shops: Shop[] }>("/shops").then((d) => d.shops);
}

export function createVisitCheckin(payload: {
  shopId: string;
  location: GeoPoint;
  gpsAccuracyMeters?: number;
  isMockLocation?: boolean;
  deviceInfo?: string;
  routeId?: string;
}) {
  return apiPost<{ visit: { _id: string; shopId: string; checkInAt: string } }>("/visits/checkin", payload).then((d) => d.visit);
}

export async function uploadSelfie(uri: string): Promise<{ path: string; mimeType: string; size: number }> {
  const name = uri.split("/").pop() || "selfie.jpg";
  const ext = (name.split(".").pop() || "jpg").toLowerCase();
  const type = ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : "image/jpeg";
  const form = new FormData();
  form.append("selfie", { uri, name, type } as unknown as Blob);

  const token = getAccessTokenMem();
  const res = await fetch(`${getBaseUrl()}/uploads/selfie`, {
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    body: form,
  });
  const json = (await res.json()) as { success: boolean; data?: { file: { path: string; mimeType: string; size: number } }; message?: string };
  if (!res.ok || !json.success || !json.data) throw new Error(json.message || "Upload failed");
  return json.data.file;
}

export function createOrder(payload: { shopId: string; visitId?: string; items: OrderItem[] }) {
  return apiPost<{ order: Order }>("/orders", payload).then((d) => d.order);
}

export function getMyOrders() {
  return apiGet<{ orders: Order[] }>("/orders/my").then((d) => d.orders);
}

export interface VisitReportPayload {
  outcome?: string;
  interestLevel?: string;
  stockStatus?: string;
  competitorActivity?: string;
  discussionSummary?: string;
  ownerFeedback?: string;
  nextAction?: string;
  nextActionDate?: string;
  checkOutAt?: string;
  report?: string;
}

export function submitVisitReport(visitId: string, payload: VisitReportPayload) {
  return apiPost<{ visit: unknown; report: unknown }>(`/visits/${visitId}/report`, payload);
}

export function getMyVisits(agentId?: string) {
  return apiGet<{ visits: any[] }>("/visits", agentId ? { agentId } : undefined).then((d) => d.visits);
}
