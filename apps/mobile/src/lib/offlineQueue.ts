import { getItem, setItem } from "./mmkvStore";
import NetInfo from "@react-native-community/netinfo";
import { createOrder, createVisitCheckin, uploadSelfie } from "./endpoints";

export type QueueItem =
  | { id: string; kind: "checkin"; createdAt: string; payload: Parameters<typeof createVisitCheckin>[0]; selfieUrl?: string }
  | { id: string; kind: "order"; createdAt: string; payload: Parameters<typeof createOrder>[0] };

const KEY = "nff_offline_queue_v1";
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
export function subscribeQueue(listener: () => void) { listeners.add(listener); return () => listeners.delete(listener); }

function uid() { return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`; }

export async function getQueue(): Promise<QueueItem[]> {
  const raw = await getItem(KEY);
  if (!raw) return [];
  try { return JSON.parse(raw) as QueueItem[]; } catch { return []; }
}
async function setQueue(items: QueueItem[]) {
  await setItem(KEY, JSON.stringify(items));
  emit();
}

export async function enqueue(item: Omit<QueueItem, "id" | "createdAt">): Promise<QueueItem> {
  const q = await getQueue();
  const full = { ...item, id: uid(), createdAt: new Date().toISOString() } as QueueItem;
  q.push(full);
  await setQueue(q);
  return full;
}

export async function removeQueueItem(id: string) {
  const q = await getQueue();
  await setQueue(q.filter((i) => i.id !== id));
}

export function isNetworkError(err: unknown): boolean {
  const e = err as { message?: string; code?: string; response?: unknown };
  if (e?.response) return false; // server responded
  const msg = (e?.message || "").toLowerCase();
  return msg.includes("network") || msg.includes("timeout") || msg.includes("failed to fetch") || e?.code === "ECONNABORTED";
}

let syncing = false;
export async function syncQueue(): Promise<{ synced: number; remaining: number }> {
  if (syncing) { const q = await getQueue(); return { synced: 0, remaining: q.length }; }
  const state = await NetInfo.fetch();
  if (!state.isConnected) { const q = await getQueue(); return { synced: 0, remaining: q.length }; }
  syncing = true;
  let synced = 0;
  try {
    const q = await getQueue();
    const remaining: QueueItem[] = [];
    for (const item of q) {
      try {
        if (item.kind === "checkin") {
          await createVisitCheckin(item.payload);
          if (item.selfieUrl) { try { await uploadSelfie(item.selfieUrl); } catch { /* non-blocking */ } }
        } else {
          await createOrder(item.payload);
        }
        synced++;
      } catch (err) {
        if (isNetworkError(err)) { remaining.push(item, ...q.slice(q.indexOf(item) + 1)); break; }
        // bad payload: drop it to avoid poison queue
      }
    }
    if (synced > 0 || remaining.length !== q.length) await setQueue(remaining);
    return { synced, remaining: remaining.length };
  } finally {
    syncing = false;
  }
}

export function startQueueAutoSync(onSync?: (r: { synced: number; remaining: number }) => void) {
  const unsub = NetInfo.addEventListener((state) => {
    if (state.isConnected) { void syncQueue().then((r) => onSync?.(r)); }
  });
  void syncQueue().then((r) => onSync?.(r));
  return unsub;
}
