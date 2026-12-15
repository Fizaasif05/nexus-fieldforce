import { apiGet, apiPost, setAccessToken } from './http';
import { apiRequest } from './http';

export type Role = 'agent' | 'manager' | 'distributor';
export interface SessionUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: Role;
  distributorId: string | null;
  isActive: boolean;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export async function login(payload: LoginPayload): Promise<SessionUser> {
  const data = await apiPost<{ user: SessionUser; accessToken: string }>('/auth/login', payload);
  setAccessToken(data.accessToken);
  return data.user;
}

export async function refreshSession(): Promise<SessionUser | null> {
  try {
    const data = await apiPost<{ user: SessionUser; accessToken: string }>('/auth/refresh');
    setAccessToken(data.accessToken);
    return data.user;
  } catch {
    setAccessToken(null);
    return null;
  }
}

export async function logout(): Promise<void> {
  try {
    await apiPost<{ loggedOut: boolean }>('/auth/logout');
  } finally {
    setAccessToken(null);
  }
}

export async function fetchMe(): Promise<SessionUser> {
  const data = await apiGet<{ user: SessionUser }>('/me');
  return data.user;
}

export type GeoPoint = { type: 'Point'; coordinates: [number, number] };

export interface LiveAgent {
  agentId: string;
  name: string;
  phone: string | null;
  lastCheckInAt: string;
  lastLocation: GeoPoint;
  lastShopId: string;
  lastVisitId: string;
}

export interface OrderItem {
  sku: string;
  name: string;
  qty: number;
  unitPrice: number;
}
export interface Order {
  _id: string;
  agentId: string;
  shopId: string | { _id: string; name?: string; address?: string };
  distributorId: string;
  items: OrderItem[];
  totalAmount: number;
  status: 'placed' | 'confirmed' | 'cancelled';
  placedAt: string;
}

export interface Shop {
  _id: string;
  name: string;
  address: string;
  location: GeoPoint;
  distributorId: string;
  contactPerson?: string;
  phone?: string;
  isActive?: boolean;
}

export interface AgentSummary {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: string;
  isActive?: boolean;
}

export interface RouteStop {
  shopId: string | Shop;
  order: number;
  status: 'pending' | 'visited' | 'skipped';
}
export interface RoutePlan {
  _id: string;
  agentId: string | { _id: string; name?: string; email?: string; phone?: string };
  distributorId: string;
  date: string;
  status: string;
  stops: RouteStop[];
}

export function getLiveAgents() {
  return apiGet<{ agents: LiveAgent[] }>('/manager/live-agents').then((d) => d.agents);
}
export function getOrders() {
  return apiGet<{ orders: Order[] }>('/orders').then((d) => d.orders);
}
export function getRoutes(date?: string) {
  return apiGet<{ routes: RoutePlan[] }>('/routes', date ? { date } : undefined).then(
    (d) => d.routes,
  );
}

export function deleteRoute(id: string) {
  return apiRequest<{ deleted: boolean }>(`/routes/${id}`, { method: 'DELETE' });
}
export function getShops() {
  return apiGet<{ shops: Shop[] }>('/shops').then((d) => d.shops);
}

export function getManagerAgents() {
  return apiGet<{ agents: AgentSummary[] }>('/manager/agents').then((d) => d.agents);
}

export interface CreateRoutePayload {
  agentId: string;
  date: string; // YYYY-MM-DD or ISO datetime
  stops: { shopId: string; order: number }[];
}

export function createRoute(payload: CreateRoutePayload) {
  return apiPost<{ route: RoutePlan }, CreateRoutePayload>('/routes', payload);
}

export interface CreateAgentPayload {
  name: string;
  email: string;
  phone: string;
  password: string;
  role: 'agent';
}

export function createAgent(payload: CreateAgentPayload) {
  return apiPost<{ user: SessionUser }, CreateAgentPayload>('/users', payload);
}

export function deleteAgent(id: string) {
  return apiRequest<{ deleted: boolean }>(`/users/${id}`, { method: 'DELETE' });
}

export interface CreateShopPayload {
  name: string;
  address: string;
  location: { type: 'Point'; coordinates: [number, number] };
  contactPerson?: string;
  phone?: string;
}

export function createShop(payload: CreateShopPayload) {
  return apiPost<{ shop: Shop }, CreateShopPayload>('/shops', payload);
}

export interface VisitListItem {
  _id: string;
  agentId: string | { _id: string; name?: string; email?: string };
  shopId: string | { _id: string; name?: string; address?: string };
  checkInAt: string;
  checkOutAt?: string | null;
}

export function getVisits(params?: { agentId?: string; limit?: number }) {
  return apiGet<{ visits: VisitListItem[] }>(
    '/visits',
    params as Record<string, unknown> | undefined,
  ).then((d) => d.visits);
}

export interface ManagerDashboard {
  totalActiveAgents: number;
  totalAgents: number;
  visitsDone: number;
  visitsPlanned: number;
  ordersToday: number;
  totalRevenue: number;
  pendingVisits: number;
  reportsSubmitted: number;
  geofenceRejects: number;
  recentActivity: {
    id: string;
    agentName: string;
    shopName: string;
    checkInAt: string;
    checkOutAt: string | null;
  }[];
}

export function getManagerDashboard() {
  return apiGet<{ dashboard: ManagerDashboard }>('/manager/dashboard').then((d) => d.dashboard);
}

export type AgentPeriod = 'week' | 'month' | 'year';
export interface AgentSeriesPoint {
  key: string;
  label: string;
  visits: number;
  orders: number;
  revenue: number;
  hours: number;
}
export interface AgentDashboard {
  period: AgentPeriod;
  range: { start: string; end: string };
  summary: {
    visits: number;
    plannedVisits: number;
    completedVisits: number;
    openVisits: number;
    orders: number;
    revenue: number;
    reports: number;
    attendanceDays: number;
    hoursWorked: number;
    leaveDays: number;
    completionRate: number;
  };
  comparison: {
    visits: number | null;
    orders: number | null;
    reports: number | null;
  };
  breakdown: {
    visits: { completed: number; open: number };
    orders: { placed: number; confirmed: number; cancelled: number };
  };
  series: AgentSeriesPoint[];
  recentActivity: {
    id: string;
    shopName: string;
    checkInAt: string;
    checkOutAt: string | null;
  }[];
}

export function getAgentDashboard(period: AgentPeriod) {
  return apiGet<{ dashboard: AgentDashboard }>('/agent/dashboard', { period }).then(
    (d) => d.dashboard,
  );
}

export interface AttendanceRecord {
  _id: string;
  agentId: string;
  distributorId: string;
  date: string;
  timeIn: string;
  timeOut: string | null;
  createdAt?: string;
  updatedAt?: string;
}
export interface MyAttendance {
  records: AttendanceRecord[];
  today: AttendanceRecord | null;
}
export function getMyAttendance(params?: { from?: string; to?: string; limit?: number }) {
  return apiGet<MyAttendance>('/attendance/my', params as Record<string, unknown> | undefined);
}
export function clockIn() {
  return apiPost<{ attendance: AttendanceRecord }>('/attendance/time-in', {});
}
export function clockOut() {
  return apiPost<{ attendance: AttendanceRecord }>('/attendance/time-out', {});
}

export type LeaveType = 'casual' | 'sick' | 'annual' | 'unpaid';
export type LeaveStatus = 'Pending' | 'Approved' | 'Rejected' | 'Cancelled';
export interface LeaveUser {
  _id: string;
  name?: string;
  email?: string;
  phone?: string;
}
export interface LeaveRequest {
  _id: string;
  agentId: string | LeaveUser;
  distributorId: string;
  type: LeaveType;
  startDate: string;
  endDate: string;
  reason: string;
  status: LeaveStatus;
  reviewedBy: string | LeaveUser | null;
  reviewedAt: string | null;
  reviewNote?: string;
  createdAt?: string;
  updatedAt?: string;
}
export interface LeaveSummary {
  year: number;
  total: number;
  pending: number;
  approved: number;
  rejected: number;
  cancelled: number;
  approvedDays: number;
}
export interface MyLeaves {
  records: LeaveRequest[];
  summary: LeaveSummary;
}
export function getMyLeaves(params?: { status?: LeaveStatus; year?: number; limit?: number }) {
  return apiGet<MyLeaves>('/leaves/my', params as Record<string, unknown> | undefined);
}
export interface ApplyLeavePayload {
  type: LeaveType;
  startDate: string;
  endDate: string;
  reason: string;
}
export function applyLeave(payload: ApplyLeavePayload) {
  return apiPost<{ leave: LeaveRequest }>('/leaves', payload);
}
export function cancelLeave(id: string) {
  return apiRequest<{ leave: LeaveRequest }>(`/leaves/${id}`, { method: 'DELETE' });
}
export function getManagerLeaves(params?: { status?: LeaveStatus; limit?: number }) {
  return apiGet<{ leaves: LeaveRequest[] }>(
    '/manager/leaves',
    params as Record<string, unknown> | undefined,
  ).then((d) => d.leaves);
}
export interface ReviewLeavePayload {
  status: 'Approved' | 'Rejected';
  note?: string;
}
export function reviewLeave(id: string, payload: ReviewLeavePayload) {
  return apiPost<{ leave: LeaveRequest }>(`/manager/leaves/${id}/review`, payload);
}

export function getHealth() {
  return apiGet<{ status: string; service: string; db?: string; time: string }>('/health');
}
