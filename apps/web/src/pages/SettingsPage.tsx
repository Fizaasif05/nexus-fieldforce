import { useMemo, useState, useEffect } from 'react';
import { useAuth } from '../lib/auth';
import { Role } from '../lib/api/endpoints';
import { AuthContext } from '../lib/auth';
import { useQuery } from '@tanstack/react-query';
import { Activity, Bell, Database, Server, ShieldCheck, UserCircle2, Wifi } from 'lucide-react';
import { PageHeader } from '../components/ui';
import { getHealth } from '../lib/api/endpoints';
import { getAccessToken } from '../lib/api/http';

function Toggle({
  label,
  desc,
  value,
  onChange,
}: {
  label: string;
  desc: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex items-center justify-between gap-4 py-3 border-b border-primary/20 last:border-b-0 cursor-pointer">
      <div>
        <p className="text-sm text-text">{label}</p>
        <p className="text-[11px] text-muted mt-0.5">{desc}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={value}
        onClick={() => onChange(!value)}
        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${value ? 'bg-primary' : 'bg-surface'} dark:bg-surface/30`}
      >
        <span
          className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${value ? 'translate-x-6' : 'translate-x-1'}`}
        />
      </button>
    </label>
  );
}

export function SettingsPage() {
  const { user } = useAuth();
  const role: Role = user?.role ?? 'manager';
  if (role === 'distributor') {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center p-6">
        <div className="text-center">
          <p className="text-4xl font-bold text-danger">403</p>
          <h2 className="mt-4 text-2xl font-semibold text-text">Not authorized</h2>
          <p className="mt-2 text-muted">Distributor role does not have access to this page.</p>
          <button
            onClick={() => (window.location.href = '/distributor')}
            className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-button bg-primary text-white text-sm font-medium hover:bg-primary/90 transition-colors"
          >
            Go to Distributor Console
          </button>
        </div>
      </div>
    );
  }
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [smsAlerts, setSmsAlerts] = useState(false);
  const [socketStatus, setSocketStatus] = useState<'connected' | 'disconnected'>('disconnected');
  const { data: health } = useQuery({
    queryKey: ['health'],
    queryFn: getHealth,
    refetchInterval: 15000,
    retry: 1,
  });

  useEffect(() => {
    setSocketStatus(getAccessToken() ? 'connected' : 'disconnected');
  }, []);

  const dbStatus = useMemo(() => (health?.db ? health.db : 'unknown'), [health]);

  return (
    <div>
      <PageHeader
        title="Settings"
        subtitle="Manage your profile, system status, and notification preferences."
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="bg-surface rounded-card border border-primary/20 shadow-card p-5">
          <div className="flex items-center gap-2 mb-4">
            <UserCircle2 size={16} className="text-primary" />
            <h2 className="font-heading font-semibold text-text">Profile information</h2>
          </div>
          <div className="space-y-4">
            <label className="block">
              <span className="text-xs text-muted mb-1 block">Manager name</span>
              <input
                value={user?.name ?? ''}
                readOnly
                className="w-full px-3 py-2 rounded-button bg-bg/60 border border-primary/30 text-sm text-text"
              />
            </label>
            <label className="block">
              <span className="text-xs text-muted mb-1 block">Email</span>
              <input
                value={user?.email ?? ''}
                readOnly
                className="w-full px-3 py-2 rounded-button bg-bg/60 border border-primary/30 text-sm text-text"
              />
            </label>
            <label className="block">
              <span className="text-xs text-muted mb-1 block">Role</span>
              <input
                value={user?.role ?? ''}
                readOnly
                className="w-full px-3 py-2 rounded-button bg-bg/60 border border-primary/30 text-sm text-text capitalize"
              />
            </label>
            <p className="text-[11px] text-muted">
              Profile editing can be connected to an admin endpoint in a later release.
            </p>
          </div>
        </section>

        <section className="bg-surface rounded-card border border-primary/20 shadow-card p-5">
          <div className="flex items-center gap-2 mb-4">
            <Activity size={16} className="text-primary" />
            <h2 className="font-heading font-semibold text-text">System health</h2>
          </div>
          <div className="space-y-3">
            <div className="flex items-center gap-3 rounded-lg border border-primary/20 bg-bg/50 px-3 py-2.5">
              <div className="flex items-center gap-2 text-sm text-text">
                <span className="text-muted">Session / Socket auth</span>
                <span className="text-primary">
                  {socketStatus === 'connected' ? 'Ready' : 'Disconnected'}
                </span>
              </div>
              <span
                className={`text-xs px-2 py-1 rounded-full border ${socketStatus === 'connected' ? 'text-primary-600 bg-primary/10 border-primary/20' : 'text-amber-600 dark:text-amber-300 bg-amber-500/10 border-amber-500/20'}`}
              >
                ready
              </span>
            </div>
            <div className="flex items-center gap-3 rounded-lg border border-primary/20 bg-bg/50 px-3 py-2.5">
              <div className="flex items-center gap-2 text-sm text-text">
                <span className="text-muted">API status</span>
                <span className="text-primary">
                  {health?.status === 'ok' ? 'Online' : 'Unavailable'}
                </span>
              </div>
              <span
                className={`text-xs px-2 py-1 rounded-full border ${health?.status === 'ok' ? 'text-primary-600 bg-primary/10 border-primary/20' : 'text-amber-600 dark:text-amber-300 bg-amber-500/10 border-amber-500/20'}`}
              >
                online
              </span>
            </div>
            <div className="flex items-center gap-3 rounded-lg border border-primary/20 bg-bg/50 px-3 py-2.5">
              <div className="flex items-center gap-2 text-sm text-text">
                <span className="text-muted">Database</span>
                <span className="text-primary">
                  {dbStatus === 'connected' ? 'MongoDB Connected' : dbStatus}
                </span>
              </div>
              <span
                className={`text-xs px-2 py-1 rounded-full border ${dbStatus === 'connected' ? 'text-primary-600 bg-primary/10 border-primary/20' : 'text-amber-600 dark:text-amber-300 bg-amber-500/10 border-amber-500/20'}`}
              >
                connected
              </span>
            </div>
            <div className="flex items-center gap-3 rounded-lg border border-primary/20 bg-bg/50 px-3 py-2.5">
              <div className="flex items-center gap-2 text-sm text-text">
                <span className="text-muted">Auth mode</span>
                <span className="text-primary">
                  {!!getAccessToken() ? 'Access token active' : 'No access token'}
                </span>
              </div>
              <span
                className={`text-xs px-2 py-1 rounded-full border ${!!getAccessToken() ? 'text-primary-600 bg-primary/10 border-primary/20' : 'text-amber-600 dark:text-amber-300 bg-amber-500/10 border-amber-500/20'}`}
              >
                token
              </span>
            </div>
          </div>
        </section>

        <section className="bg-surface rounded-card border border-primary/20 shadow-card p-5 lg:col-span-2">
          <div className="flex items-center gap-2 mb-2">
            <Bell size={16} className="text-primary" />
            <h2 className="font-heading font-semibold text-text">Notifications</h2>
          </div>
          <p className="text-xs text-muted mb-2">
            UI preferences for demo. Delivery wiring can be added later.
          </p>
          <div>
            <Toggle
              label="Email alerts on new orders"
              desc="Notify managers when a new order is placed."
              value={emailAlerts}
              onChange={setEmailAlerts}
            />
            <Toggle
              label="SMS alerts for geofence rejections"
              desc="Alert when an agent check-in is rejected outside 100m."
              value={smsAlerts}
              onChange={setSmsAlerts}
            />
          </div>
        </section>
      </div>
    </div>
  );
}
