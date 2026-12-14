import { useMemo, useState } from 'react';
import { useAuth } from '../lib/auth';
import { AuthContext } from '../lib/auth';
import { Role } from '../lib/api/endpoints';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  Download,
  ExternalLink,
  FileText,
  Mail,
  Phone,
  Plus,
  Route as RouteIcon,
  ShoppingCart,
  Trash2,
  TrendingUp,
  UserRound,
  X,
  MapPinCheck,
} from 'lucide-react';
import {
  createAgent,
  deleteAgent,
  getManagerAgents,
  getOrders,
  getRoutes,
  getVisits,
  type AgentSummary,
  type RoutePlan,
  type Shop,
} from '../lib/api/endpoints';
import { getApiErrorMessage, getAccessToken } from '../lib/api/http';
import {
  PageHeader,
  StatCard,
  EmptyState,
  Drawer,
  StatusBadge,
  stagger,
  fadeUp,
} from '../components/ui';

type FormState = { name: string; email: string; phone: string; password: string };
const empty: FormState = { name: '', email: '', phone: '', password: '' };

function fmtMoney(n: number) {
  return new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(n);
}
function fmtDate(iso: string) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString();
}
function initials(name: string) {
  return (
    name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase())
      .join('') || 'A'
  );
}
function agentIdOf(r: RoutePlan) {
  const a = r.agentId as any;
  return typeof a === 'object' ? String(a?._id || '') : String(a || '');
}
function stopNames(r: RoutePlan) {
  const names = (r.stops || [])
    .map((s) => {
      const shop = s.shopId as string | Shop;
      return typeof shop === 'object' && shop ? shop.name || 'Shop' : null;
    })
    .filter(Boolean) as string[];
  return names;
}
function visitShopName(v: any) {
  const s = v.shopId;
  return typeof s === 'object' ? s?.name || 'Shop' : 'Shop';
}
function pdfUrl(visitId: string) {
  const base = (import.meta as any).env?.VITE_API_URL || 'http://localhost:4000';
  const token = getAccessToken();
  return `${base}/visits/${visitId}/pdf${token ? `?token=${encodeURIComponent(token)}` : ''}`;
}

export function AgentsPage() {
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
  const {
    data: agents = [],
    isLoading,
    isError,
  } = useQuery({ queryKey: ['manager-agents'], queryFn: getManagerAgents });
  const { data: orders = [] } = useQuery({ queryKey: ['orders'], queryFn: getOrders });
  const { data: routes = [] } = useQuery({ queryKey: ['routes-all'], queryFn: () => getRoutes() });
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<FormState>(empty);
  const [err, setErr] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [selected, setSelected] = useState<AgentSummary | null>(null);
  const { data: selectedVisits = [] } = useQuery({
    queryKey: ['visits', selected?.id],
    queryFn: () => getVisits({ agentId: selected!.id, limit: 5 }),
    enabled: !!selected?.id,
  });

  const mutation = useMutation({
    mutationFn: createAgent,
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['manager-agents'] });
      setOpen(false);
      setForm(empty);
      setErr(null);
      setToast('Agent created successfully.');
      window.setTimeout(() => setToast(null), 3000);
    },
    onError: (e) => setErr(getApiErrorMessage(e)),
  });
  const deleteMutation = useMutation({
    mutationFn: deleteAgent,
    onSuccess: async (_data, deletedId) => {
      await qc.invalidateQueries({ queryKey: ['manager-agents'] });
      setToast('Agent deleted.');
      window.setTimeout(() => setToast(null), 3000);
      setSelected((s) => (s?.id === deletedId ? null : s));
    },
    onError: (e) => setToast(getApiErrorMessage(e)),
  });

  function onChange<K extends keyof FormState>(k: K, v: FormState[K]) {
    setForm((p) => ({ ...p, [k]: v }));
  }
  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    if (!form.name.trim() || !form.email.trim() || !form.phone.trim() || !form.password) {
      setErr('All fields are required.');
      return;
    }
    if (form.password.length < 8) {
      setErr('Password must be at least 8 characters.');
      return;
    }
    mutation.mutate({
      name: form.name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      password: form.password,
      role: 'agent',
    });
  }

  const selectedStats = useMemo(() => {
    if (!selected) return null;
    const agentOrders = (orders || []).filter((o) => String(o.agentId) === selected.id);
    const agentRoutes = (routes || []).filter((r) => agentIdOf(r) === selected.id);
    const visits = agentRoutes.reduce(
      (acc, r) => acc + (r.stops || []).filter((s) => s.status === 'visited').length,
      0,
    );
    const sales = agentOrders.reduce((s, o) => s + (o.totalAmount || 0), 0);
    return { orders: agentOrders, routes: agentRoutes.slice(0, 5), visits, sales };
  }, [selected, orders, routes]);

  return (
    <div>
      <PageHeader
        title="Agents"
        subtitle="Field agents in your distributor scope."
        action={
          role !== 'distributor' ? (
            <button
              onClick={() => {
                setErr(null);
                setOpen(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-button bg-accent text-white text-sm font-medium hover:bg-accent/90 shadow-glow transition-colors"
            >
              <Plus size={16} /> Create Agent
            </button>
          ) : null
        }
      />
      {toast && (
        <div className="mb-4 rounded-card border border-emerald-400/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
          {toast}
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-3 mb-6">
        <StatCard label="Total agents" value={agents.length} />
        <StatCard label="Active" value={agents.filter((a) => a.isActive !== false).length} />
        <StatCard label="Scope" value="Distributor" hint="Server-enforced" />
      </div>

      <div className="glass rounded-card shadow-card overflow-hidden">
        <div className="px-4 py-3 border-b border-white/10 flex items-center gap-2">
          <UserRound size={15} className="text-accent" />
          <span className="text-sm font-medium">Agent list</span>
          <span className="ml-auto text-[11px] text-muted">Click a row for profile</span>
        </div>
        {isLoading && <div className="p-4 text-sm text-muted">Loading agents...</div>}
        {isError && <div className="p-4 text-sm text-red-300">Failed to load agents.</div>}
        {!isLoading && !isError && agents.length === 0 && (
          <div className="p-4">
            <EmptyState title="No agents found" detail="Create an agent to get started." />
          </div>
        )}
        {!isLoading && !isError && agents.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-muted border-b border-white/10">
                  <th className="px-4 py-3 font-medium">Name</th>
                  <th className="px-4 py-3 font-medium">Email</th>
                  <th className="px-4 py-3 font-medium">Phone</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium w-20">Action</th>
                </tr>
              </thead>
              <motion.tbody
                variants={stagger}
                initial="hidden"
                animate="show"
                className="divide-y divide-white/5"
              >
                {agents.map((a: AgentSummary) => (
                  <motion.tr
                    key={a.id}
                    variants={fadeUp}
                    onClick={() => role !== 'distributor' && setSelected(a)}
                    className="cursor-pointer transition-all duration-200 hover:bg-white/[0.05] hover:scale-[1.01] origin-left"
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="h-8 w-8 rounded-full bg-accent/15 border border-accent/25 text-accent text-xs font-bold flex items-center justify-center">
                          {initials(a.name)}
                        </div>
                        <span className="text-text font-medium">{a.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-muted">{a.email}</td>
                    <td className="px-4 py-3 text-muted">{a.phone}</td>
                    <td className="px-4 py-3">
                      <StatusBadge value={a.isActive === false ? 'Inactive' : 'Active'} />
                    </td>
                    <td className="px-4 py-3">
                      {role !== 'distributor' ? (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            if (window.confirm(`Delete agent "${a.name}"? This cannot be undone.`))
                              deleteMutation.mutate(a.id);
                          }}
                          className="p-2 rounded-lg text-danger hover:bg-danger/10 border border-transparent hover:border-danger/20"
                          title="Delete agent"
                        >
                          <Trash2 size={15} />
                        </button>
                      ) : null}
                    </td>
                  </motion.tr>
                ))}
              </motion.tbody>
            </table>
          </div>
        )}
      </div>

      <Drawer
        open={!!selected}
        onClose={() => setSelected(null)}
        title={selected?.name || 'Agent'}
        subtitle="Agent profile and performance"
      >
        {selected && selectedStats && (
          <div className="space-y-5">
            <div className="flex items-center gap-4">
              <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-accent/30 to-accent/5 border border-accent/30 text-accent font-heading font-bold text-lg flex items-center justify-center shadow-glow">
                {initials(selected.name)}
              </div>
              <div className="min-w-0">
                <p className="text-lg font-semibold text-text truncate">{selected.name}</p>
                <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1 text-xs text-muted">
                  <span className="inline-flex items-center gap-1.5">
                    <Mail size={12} />
                    {selected.email}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Phone size={12} />
                    {selected.phone}
                  </span>
                </div>
              </div>
              <div className="ml-auto">
                <StatusBadge value={selected.isActive === false ? 'Inactive' : 'Active'} />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-card bg-white/[0.03] border border-white/10 p-3">
                <div className="flex items-center gap-2 text-muted mb-1">
                  <MapPinCheck size={13} className="text-accent" />
                  <span className="text-[11px]">Check-ins</span>
                </div>
                <p className="text-xl font-heading font-bold text-text">{selectedStats.visits}</p>
              </div>
              <div className="rounded-card bg-white/[0.03] border border-white/10 p-3">
                <div className="flex items-center gap-2 text-muted mb-1">
                  <ShoppingCart size={13} className="text-accent" />
                  <span className="text-[11px]">Orders</span>
                </div>
                <p className="text-xl font-heading font-bold text-text">
                  {selectedStats.orders.length}
                </p>
              </div>
              <div className="rounded-card bg-white/[0.03] border border-white/10 p-3">
                <div className="flex items-center gap-2 text-muted mb-1">
                  <TrendingUp size={13} className="text-accent" />
                  <span className="text-[11px]">Revenue</span>
                </div>
                <p className="text-xl font-heading font-bold text-text">
                  {fmtMoney(selectedStats.sales)}
                </p>
              </div>
            </div>

            <div>
              <div className="flex items-center gap-2 mb-3">
                <RouteIcon size={14} className="text-accent" />
                <h3 className="text-sm font-medium text-text">Recent routes</h3>
              </div>
              {selectedStats.routes.length === 0 ? (
                <p className="text-sm text-muted">No routes assigned yet.</p>
              ) : (
                <div className="space-y-2">
                  {selectedStats.routes.map((r) => {
                    const names = stopNames(r);
                    const shown = names.slice(0, 3);
                    const more = names.length - shown.length;
                    return (
                      <div
                        key={r._id}
                        className="rounded-card border border-white/10 bg-white/[0.02] px-4 py-3"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-sm text-text">{fmtDate(r.date)}</p>
                            <p className="text-[11px] text-muted mt-0.5">
                              {r.stops?.length ?? 0} stops:{' '}
                              {shown.length ? shown.join(', ') : 'â€”'}
                              {more > 0 ? ` +${more} more` : ''}
                            </p>
                          </div>
                          <StatusBadge value={r.status} />
                        </div>
                        <p className="text-[11px] text-muted mt-2">
                          {(r.stops || []).filter((s) => s.status === 'visited').length} visited
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div>
              <div className="flex items-center gap-2 mb-3">
                <FileText size={14} className="text-accent" />
                <h3 className="text-sm font-medium text-text">Recent visit reports</h3>
              </div>
              {selectedVisits.length === 0 ? (
                <p className="text-sm text-muted">No visits found for this agent yet.</p>
              ) : (
                <div className="space-y-2">
                  {selectedVisits.map((v: any) => (
                    <div
                      key={v._id}
                      className="rounded-card border border-white/10 bg-white/[0.02] px-4 py-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm text-text truncate">{visitShopName(v)}</p>
                        <p className="text-[11px] text-muted mt-0.5">
                          {new Date(v.checkInAt).toLocaleString()}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <a
                          href={pdfUrl(v._id)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-button border border-accent/30 text-accent text-[11px] hover:bg-accent/10"
                        >
                          <ExternalLink size={12} /> View PDF
                        </a>
                        <a
                          href={`${pdfUrl(v._id)}&download=1`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-button border border-white/15 text-text text-[11px] hover:bg-white/5"
                        >
                          <Download size={12} /> Download PDF
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Drawer>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button
            aria-label="Close modal"
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => !mutation.isPending && setOpen(false)}
          />
          <div className="relative w-full max-w-lg glass rounded-card shadow-card border border-white/10 p-6">
            <div className="flex items-start justify-between gap-4 mb-5">
              <div>
                <h2 className="font-heading text-lg font-semibold text-text">Create agent</h2>
                <p className="text-xs text-muted mt-1">
                  Creates an agent account (role: agent) in your distributor.
                </p>
              </div>
              <button
                onClick={() => !mutation.isPending && setOpen(false)}
                className="p-1.5 rounded-button text-muted hover:text-text hover:bg-white/5"
              >
                <X size={16} />
              </button>
            </div>
            <form onSubmit={onSubmit} className="space-y-4">
              <label className="block">
                <span className="text-xs text-muted mb-1 block">Name *</span>
                <input
                  value={form.name}
                  onChange={(e) => onChange('name', e.target.value)}
                  required
                  className="w-full px-3 py-2 rounded-button bg-bg/60 border border-white/10 text-sm text-text outline-none focus:border-accent/50"
                  placeholder="Agent name"
                />
              </label>
              <label className="block">
                <span className="text-xs text-muted mb-1 block">Email *</span>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => onChange('email', e.target.value)}
                  required
                  className="w-full px-3 py-2 rounded-button bg-bg/60 border border-white/10 text-sm text-text outline-none focus:border-accent/50"
                  placeholder="agent@example.com"
                />
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block">
                  <span className="text-xs text-muted mb-1 block">Phone *</span>
                  <input
                    value={form.phone}
                    onChange={(e) => onChange('phone', e.target.value)}
                    required
                    className="w-full px-3 py-2 rounded-button bg-bg/60 border border-white/10 text-sm text-text outline-none focus:border-accent/50"
                    placeholder="03xxxxxxxxx"
                  />
                </label>
                <label className="block">
                  <span className="text-xs text-muted mb-1 block">Password *</span>
                  <input
                    type="password"
                    value={form.password}
                    onChange={(e) => onChange('password', e.target.value)}
                    required
                    className="w-full px-3 py-2 rounded-button bg-bg/60 border border-white/10 text-sm text-text outline-none focus:border-accent/50"
                    placeholder="Min 8 characters"
                  />
                </label>
              </div>
              {err && (
                <div className="rounded-button border border-red-400/30 bg-red-500/10 px-3 py-2 text-sm text-red-200">
                  {err}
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
                  className="px-4 py-2 rounded-button bg-accent text-white text-sm font-medium hover:bg-accent/90 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {mutation.isPending ? 'Creating...' : 'Create agent'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
