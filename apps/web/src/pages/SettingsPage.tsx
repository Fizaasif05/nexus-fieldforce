import { useMemo, useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Activity, Bell, Database, Server, ShieldCheck, UserCircle2, Wifi } from "lucide-react";
import { PageHeader } from "../components/ui";
import { useAuth } from "../lib/auth";
import { getHealth } from "../lib/api/endpoints";
import { getAccessToken } from "../lib/api/http";

function Toggle({ label, desc, value, onChange }: { label: string; desc: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center justify-between gap-4 py-3 border-b border-border last:border-b-0 cursor-pointer">
      <div>
        <p className="text-sm text-text">{label}</p>
        <p className="text-[11px] text-muted mt-0.5">{desc}</p>
      </div>
      <button type="button" role="switch" aria-checked={value} onClick={() => onChange(!value)} className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${value ? "bg-accent" : "bg-slate-300 dark:bg-slate-700"}`}>
        <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${value ? "translate-x-6" : "translate-x-1"}`} />
      </button>
    </label>
  );
}

export function SettingsPage() {
  const { user } = useAuth();
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [smsAlerts, setSmsAlerts] = useState(false);
  const [socketStatus, setSocketStatus] = useState<"connected" | "disconnected">("disconnected");
  const { data: health } = useQuery({ queryKey: ["health"], queryFn: getHealth, refetchInterval: 15000, retry: 1 });

  useEffect(() => {
    // lightweight status hint: socket hook lives on live dashboard; show token/session readiness here
    setSocketStatus(getAccessToken() ? "connected" : "disconnected");
  }, []);

  const dbStatus = useMemo(() => (health?.db ? health.db : "unknown"), [health]);

  return (
    <div>
      <PageHeader title="Settings" subtitle="Manage your profile, system status, and notification preferences." />

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="bg-surface rounded-card border border-border shadow-card p-5">
          <div className="flex items-center gap-2 mb-4"><UserCircle2 size={16} className="text-accent" /><h2 className="font-heading font-semibold text-text">Profile information</h2></div>
          <div className="space-y-4">
            <label className="block">
              <span className="text-xs text-muted mb-1 block">Manager name</span>
              <input value={user?.name ?? ""} readOnly className="w-full px-3 py-2 rounded-button bg-slate-50 dark:bg-slate-900/60 border border-slate-300 dark:border-white/10 text-sm text-slate-900 dark:text-text" />
            </label>
            <label className="block">
              <span className="text-xs text-muted mb-1 block">Email</span>
              <input value={user?.email ?? ""} readOnly className="w-full px-3 py-2 rounded-button bg-slate-50 dark:bg-slate-900/60 border border-slate-300 dark:border-white/10 text-sm text-slate-900 dark:text-text" />
            </label>
            <label className="block">
              <span className="text-xs text-muted mb-1 block">Role</span>
              <input value={user?.role ?? ""} readOnly className="w-full px-3 py-2 rounded-button bg-slate-50 dark:bg-slate-900/60 border border-slate-300 dark:border-white/10 text-sm text-slate-900 dark:text-text capitalize" />
            </label>
            <p className="text-[11px] text-muted">Profile editing can be connected to an admin endpoint in a later release.</p>
          </div>
        </section>

        <section className="bg-surface rounded-card border border-border shadow-card p-5">
          <div className="flex items-center gap-2 mb-4"><Activity size={16} className="text-accent" /><h2 className="font-heading font-semibold text-text">System health</h2></div>
          <div className="space-y-3">
            <StatusRow icon={<Wifi size={15} />} label="Session / Socket auth" value={socketStatus === "connected" ? "Ready" : "Disconnected"} ok={socketStatus === "connected"} />
            <StatusRow icon={<Server size={15} />} label="API status" value={health?.status === "ok" ? "Online" : "Unavailable"} ok={health?.status === "ok"} />
            <StatusRow icon={<Database size={15} />} label="Database" value={dbStatus === "connected" ? "MongoDB Connected" : dbStatus} ok={dbStatus === "connected"} />
            <StatusRow icon={<ShieldCheck size={15} />} label="Auth mode" value={getAccessToken() ? "Access token active" : "No access token"} ok={!!getAccessToken()} />
          </div>
        </section>

        <section className="bg-surface rounded-card border border-border shadow-card p-5 lg:col-span-2">
          <div className="flex items-center gap-2 mb-2"><Bell size={16} className="text-accent" /><h2 className="font-heading font-semibold text-text">Notifications</h2></div>
          <p className="text-xs text-muted mb-2">UI preferences for demo. Delivery wiring can be added later.</p>
          <div>
            <Toggle label="Email alerts on new orders" desc="Notify managers when a new order is placed." value={emailAlerts} onChange={setEmailAlerts} />
            <Toggle label="SMS alerts for geofence rejections" desc="Alert when an agent check-in is rejected outside 100m." value={smsAlerts} onChange={setSmsAlerts} />
          </div>
        </section>
      </div>
    </div>
  );
}

function StatusRow({ icon, label, value, ok }: { icon: React.ReactNode; label: string; value: string; ok: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-slate-50 dark:bg-white/[0.02] px-3 py-2.5">
      <div className="flex items-center gap-2 text-sm text-text"><span className="text-muted">{icon}</span>{label}</div>
      <span className={`text-xs px-2 py-1 rounded-full border ${ok ? "text-emerald-600 dark:text-emerald-300 bg-emerald-500/10 border-emerald-500/20" : "text-amber-600 dark:text-amber-300 bg-amber-500/10 border-amber-500/20"}`}>{value}</span>
    </div>
  );
}
