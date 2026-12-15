import { useState } from 'react';
import { useAuth } from '../lib/auth';
import { Role } from '../lib/api/endpoints';
import { AuthContext } from '../lib/auth';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { CalendarDays, Check, MapPin, Plus, Route as RouteIcon, Trash2, X } from 'lucide-react';
import {
  createRoute,
  deleteRoute,
  getManagerAgents,
  getRoutes,
  getShops,
  type RoutePlan,
  type Shop,
} from '../lib/api/endpoints';
import { getApiErrorMessage } from '../lib/api/http';
import { PageHeader, StatCard, EmptyState, StatusBadge, stagger, fadeUp } from '../components/ui';

function todayIso() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function shopName(stop: RoutePlan['stops'][number]) {
  const s = stop.shopId as string | Shop;
  return typeof s === 'string' ? s.slice(-8) : s.name;
}

function agentLabel(r: RoutePlan) {
  const a = r.agentId;
  if (a && typeof a === 'object') {
    const obj = a as { _id?: string; name?: string; email?: string };
    return obj.name || obj.email || String(obj._id || '').slice(-8) || 'Unknown';
  }
  return String(a || '').slice(-8);
}

export function RoutesPage() {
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
  const qc = useQueryClient();
  const [date, setDate] = useState(todayIso());
  const [open, setOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [agentId, setAgentId] = useState('');
  const [routeDate, setRouteDate] = useState(todayIso());
  const [selectedShopIds, setSelectedShopIds] = useState<string[]>([]);

  const {
    data: routes = [],
    isLoading,
    isError,
  } = useQuery({
    queryKey: ['routes', date],
    queryFn: () => getRoutes(date),
  });
  const { data: agents = [] } = useQuery({
    queryKey: ['manager-agents'],
    queryFn: getManagerAgents,
    enabled: open,
  });
  const { data: shops = [] } = useQuery({ queryKey: ['shops'], queryFn: getShops, enabled: open });

  const deleteRouteMutation = useMutation({
    mutationFn: deleteRoute,
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['routes'] });
      setToast('Route deleted.');
      window.setTimeout(() => setToast(null), 3000);
    },
    onError: (err) => setToast(getApiErrorMessage(err)),
  });

  const mutation = useMutation({
    mutationFn: createRoute,
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['routes'] });
      setOpen(false);
      setFormError(null);
      setAgentId('');
      setRouteDate(todayIso());
      setSelectedShopIds([]);
      setToast('Route created successfully.');
      window.setTimeout(() => setToast(null), 3000);
    },
    onError: (err) => setFormError(getApiErrorMessage(err)),
  });

  const stopCount = routes.reduce((s, r) => s + (r.stops?.length ?? 0), 0);

  function toggleShop(shopId: string) {
    setSelectedShopIds((prev) =>
      prev.includes(shopId) ? prev.filter((id) => id !== shopId) : [...prev, shopId],
    );
  }

  function onCreate(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    if (!agentId) {
      setFormError('Please select an agent.');
      return;
    }
    if (!routeDate) {
      setFormError('Please select a date.');
      return;
    }
    if (selectedShopIds.length === 0) {
      setFormError('Select at least one shop.');
      return;
    }
    mutation.mutate({
      agentId,
      date: routeDate,
      stops: selectedShopIds.map((shopId, i) => ({ shopId, order: i + 1 })),
    });
  }

  return (
    <div>
      <PageHeader
        title="Routes"
        subtitle="Planned routes for the selected day."
        action={
          (role as Role) !== 'distributor' ? (
            <div className="flex items-center gap-2 flex-wrap">
              <label className="inline-flex items-center gap-2 px-3 py-2 rounded-button border border-white/10 bg-surface/60 text-sm text-muted">
                <CalendarDays size={15} />
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="bg-transparent text-text outline-none text-sm"
                />
              </label>
              <button
                onClick={() => {
                  setFormError(null);
                  setRouteDate(date || todayIso());
                  setOpen(true);
                }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-button bg-primary text-white text-sm font-medium hover:bg-primary/90 shadow-glow transition-colors"
              >
                <Plus size={16} />
                Create Route
              </button>
            </div>
          ) : null
        }
      />
      {toast && (
        <div className="mb-4 rounded-card border border-accent/30 bg-accent/10 px-4 py-3 text-sm text-accent-2">
          {toast}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3 mb-6">
        <StatCard label="Routes" value={routes.length} />
        <StatCard label="Total stops" value={stopCount} />
        <StatCard label="Date (UTC day)" value={date} />
      </div>

      <div className="space-y-4">
        {isLoading && (
          <div className="glass rounded-card p-4 text-sm text-muted">Loading routes...</div>
        )}
        {isError && (
          <div className="glass rounded-card p-4 text-sm text-red-300">Failed to load routes.</div>
        )}
        {!isLoading && !isError && routes.length === 0 && (
          <div className="glass rounded-card p-4">
            <EmptyState
              title="No routes for this date"
              detail="Routes created by managers will appear here."
            />
          </div>
        )}
        <motion.div variants={stagger} initial="hidden" animate="show" className="space-y-4">
          {routes.map((r) => (
            <motion.div
              variants={fadeUp}
              key={r._id}
              className="glass rounded-card shadow-card overflow-hidden transition-all duration-200 hover:bg-primary/5"
            >
              <div className="px-4 py-3 border-b border-primary/20 flex items-center justify-between gap-4">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="h-8 w-8 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
                    <RouteIcon size={15} className="text-primary" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-sm font-medium truncate block">
                      Agent {agentLabel(r)}
                    </span>
                    <span className="text-[11px] text-muted font-mono">
                      #{r._id.slice(-8)} Â· {(r.stops || []).length} stops
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge value={r.status} />
                  {(role as Role) !== 'distributor' ? (
                    <button
                      onClick={() => {
                        if (window.confirm('Delete this route? This cannot be undone.'))
                          deleteRouteMutation.mutate(r._id);
                      }}
                      className="p-2 rounded-lg text-danger hover:bg-danger/10 border border-transparent hover:border-danger/20"
                      title="Delete route"
                    >
                      <Trash2 size={15} />
                    </button>
                  ) : null}
                </div>
              </div>
              <div className="p-5">
                {!r.stops || r.stops.length === 0 ? (
                  <p className="text-sm text-muted">No stops.</p>
                ) : (
                  <div className="relative pl-2">
                    {r.stops.map((s, idx) => {
                      const visited = s.status === 'visited';
                      const last = idx === r.stops!.length - 1;
                      return (
                        <div key={`${r._id}-${idx}`} className="relative flex gap-4 pb-5 last:pb-0">
                          {!last && (
                            <span
                              className={`absolute left-[11px] top-6 bottom-0 w-px ${visited ? 'text-primary' : 'text-muted/60'}`}
                            />
                          )}
                          <div
                            className={`relative z-10 mt-0.5 h-6 w-6 rounded-full flex items-center justify-center shrink-0 border ${visited ? 'border-primary text-primary shadow-[0_0_0_4px_rgba(124,92,255,0.10)' : 'bg-white/[0.03] border-white/20 text-muted'}`}
                          >
                            {visited ? (
                              <Check size={12} strokeWidth={3} />
                            ) : (
                              <span className="h-2 w-2 rounded-full bg-white/20" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1 pt-0.5">
                            <div className="flex items-center gap-2 min-w-0">
                              <p
                                className={`text-sm truncate ${visited ? 'text-text' : 'text-text/90'}`}
                              >
                                {shopName(s)}
                              </p>
                              <span className="text-[10px] font-mono text-muted">
                                #{s.order ?? idx + 1}
                              </span>
                              <span className="ml-auto">
                                {visited ? (
                                  <StatusBadge value="visited" />
                                ) : (
                                  <span className="inline-flex items-center gap-1 text-[11px] text-muted">
                                    <MapPin size={11} />
                                    Pending
                                  </span>
                                )}
                              </span>
                            </div>
                            <p className="text-[11px] text-muted mt-0.5">
                              {visited ? 'Check-in completed' : 'Awaiting agent check-in'}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </motion.div>
          ))}
        </motion.div>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button
            aria-label="Close modal"
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => !mutation.isPending && setOpen(false)}
          />
          <div className="relative w-full max-w-2xl glass rounded-card shadow-card border border-white/10 p-6 max-h-[90vh] overflow-auto">
            <div className="flex items-start justify-between gap-4 mb-5">
              <div>
                <h2 className="font-heading text-lg font-semibold text-text">Create route</h2>
                <p className="text-xs text-muted mt-1">
                  Assign shops to an agent for a specific day.
                </p>
              </div>
              <button
                onClick={() => !mutation.isPending && setOpen(false)}
                className="p-1.5 rounded-button text-muted hover:text-text hover:bg-white/5"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={onCreate} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block">
                  <span className="text-xs text-muted mb-1 block">Agent *</span>
                  <select
                    value={agentId}
                    onChange={(e) => setAgentId(e.target.value)}
                    className="w-full px-3 py-2 rounded-button bg-bg/60 border border-primary/30 text-sm text-text outline-none focus:ring-1 focus:ring-primary/30"
                  >
                    <option value="">Select agent</option>
                    {agents.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name} ({a.email})
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="text-xs text-muted mb-1 block">Date *</span>
                  <input
                    type="date"
                    value={routeDate}
                    onChange={(e) => setRouteDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-button bg-bg/60 border border-primary/30 text-sm text-text outline-none focus:ring-1 focus:ring-primary/30"
                  />
                </label>
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-xs text-muted">Shops * (select in visit order)</span>
                  <span className="text-[11px] text-muted">{selectedShopIds.length} selected</span>
                </div>
                <div className="rounded-card border border-white/10 bg-bg/40 max-h-64 overflow-auto divide-y divide-white/5">
                  {shops.length === 0 && (
                    <div className="p-3 text-sm text-muted">No shops available.</div>
                  )}
                  {shops.map((s) => {
                    const checked = selectedShopIds.includes(s._id);
                    const order = selectedShopIds.indexOf(s._id);
                    return (
                      <label
                        key={s._id}
                        className="flex items-center gap-3 px-3 py-2 cursor-pointer hover:bg-primary/5"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleShop(s._id)}
                          className="accent-primary"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="text-sm text-text truncate">{s.name}</div>
                          <div className="text-[11px] text-muted truncate">{s.address}</div>
                        </div>
                        {checked && (
                          <span className="text-[11px] px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                            #{order + 1}
                          </span>
                        )}
                      </label>
                    );
                  })}
                </div>
              </div>

              {formError && (
                <div className="rounded-button border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger-200">
                  {formError}
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => !mutation.isPending && setOpen(false)}
                  className="px-4 py-2 rounded-button border border-white/10 text-sm text-muted hover:text-text hover:bg-white/5"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={mutation.isPending}
                  className="px-4 py-2 rounded-button bg-gradient-primary text-white text-sm font-medium hover:bg-primary/90 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {mutation.isPending ? 'Creating...' : 'Create route'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
