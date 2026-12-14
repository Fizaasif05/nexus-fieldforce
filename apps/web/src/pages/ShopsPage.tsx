import { useMemo, useState } from 'react';
import { useAuth } from '../lib/auth';
import { Role } from '../lib/api/endpoints';
import { AuthContext } from '../lib/auth';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Plus, Search, Store, X } from 'lucide-react';
import { createShop, getShops, type Shop } from '../lib/api/endpoints';
import { getApiErrorMessage } from '../lib/api/http';
import { PageHeader, StatCard, EmptyState, stagger, fadeUp } from '../components/ui';

type ShopForm = {
  name: string;
  address: string;
  contactPerson: string;
  phone: string;
  latitude: string;
  longitude: string;
};

const emptyForm: ShopForm = {
  name: '',
  address: '',
  contactPerson: '',
  phone: '',
  latitude: '',
  longitude: '',
};

export function ShopsPage() {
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
    data: shops = [],
    isLoading,
    isError,
  } = useQuery({ queryKey: ['shops'], queryFn: getShops });
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<ShopForm>(emptyForm);
  const [formError, setFormError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: createShop,
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['shops'] });
      setOpen(false);
      setForm(emptyForm);
      setFormError(null);
      setToast('Shop created successfully.');
      window.setTimeout(() => setToast(null), 3000);
    },
    onError: (err) => setFormError(getApiErrorMessage(err)),
  });

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return shops;
    return shops.filter((s) =>
      [s.name, s.address, s.contactPerson, s.phone].some((v) =>
        (v || '').toLowerCase().includes(needle),
      ),
    );
  }, [shops, q]);

  function onChange<K extends keyof ShopForm>(key: K, value: ShopForm[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    const lat = Number(form.latitude);
    const lng = Number(form.longitude);
    if (!form.name.trim() || !form.address.trim()) {
      setFormError('Shop name and address are required.');
      return;
    }
    if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
      setFormError('Latitude must be a number between -90 and 90.');
      return;
    }
    if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
      setFormError('Longitude must be a number between -180 and 180.');
      return;
    }
    mutation.mutate({
      name: form.name.trim(),
      address: form.address.trim(),
      location: { type: 'Point', coordinates: [lng, lat] },
      ...(form.contactPerson.trim() ? { contactPerson: form.contactPerson.trim() } : {}),
      ...(form.phone.trim() ? { phone: form.phone.trim() } : {}),
    });
  }

  return (
    <div>
      <PageHeader
        title="Shops"
        subtitle="Distributor-scoped shops available for visits and routes."
        action={
          <button
            onClick={() => {
              setFormError(null);
              setOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-button bg-accent text-white text-sm font-medium hover:bg-accent/90 shadow-glow transition-colors"
          >
            <Plus size={16} />
            Add Shop
          </button>
        }
      />
      {toast && (
        <div className="mb-4 rounded-card border border-emerald-400/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
          {toast}
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-3 mb-6">
        <StatCard label="Total shops" value={shops.length} />
        <StatCard label="Showing" value={filtered.length} hint={q ? 'Filtered' : 'All shops'} />
        <StatCard label="Scope" value="Distributor" hint="Server-enforced" />
      </div>

      <div className="glass rounded-card shadow-card overflow-hidden">
        <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-2">
            <Store size={15} className="text-accent" />
            <span className="text-sm font-medium">Shop list</span>
          </div>
          <label className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search shops..."
              className="pl-8 pr-3 py-2 rounded-button bg-bg/60 border border-white/10 text-sm text-text outline-none focus:border-accent/50 w-64 max-w-full"
            />
          </label>
        </div>

        {isLoading && <div className="p-4 text-sm text-muted">Loading shops...</div>}
        {isError && <div className="p-4 text-sm text-red-300">Failed to load shops.</div>}
        {!isLoading && !isError && filtered.length === 0 && (
          <div className="p-4">
            <EmptyState
              title="No shops found"
              detail={q ? 'Try a different search.' : 'Shops will appear once created.'}
            />
          </div>
        )}
        {!isLoading && !isError && filtered.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-muted border-b border-white/10">
                  <th className="px-4 py-3 font-medium">Name</th>
                  <th className="px-4 py-3 font-medium">Address</th>
                  <th className="px-4 py-3 font-medium">Contact</th>
                  <th className="px-4 py-3 font-medium">Location</th>
                </tr>
              </thead>
              <motion.tbody
                variants={stagger}
                initial="hidden"
                animate="show"
                className="divide-y divide-white/5"
              >
                {filtered.map((s: Shop) => (
                  <motion.tr
                    variants={fadeUp}
                    key={s._id}
                    className="transition-all duration-200 hover:bg-white/[0.05] hover:scale-[1.01] origin-left"
                  >
                    <td className="px-4 py-3 text-text font-medium">{s.name}</td>
                    <td className="px-4 py-3 text-muted">{s.address}</td>
                    <td className="px-4 py-3 text-muted text-xs">
                      {s.contactPerson || s.phone || '—'}
                    </td>
                    <td className="px-4 py-3 text-muted font-mono text-[11px]">
                      {s.location?.coordinates
                        ? `${s.location.coordinates[1].toFixed(5)}, ${s.location.coordinates[0].toFixed(5)}`
                        : '—'}
                    </td>
                  </motion.tr>
                ))}
              </motion.tbody>
            </table>
          </div>
        )}
      </div>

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
                <h2 className="font-heading text-lg font-semibold text-text">Add shop</h2>
                <p className="text-xs text-muted mt-1">
                  Create a new shop for the current distributor scope.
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
                <span className="text-xs text-muted mb-1 block">Shop name *</span>
                <input
                  value={form.name}
                  onChange={(e) => onChange('name', e.target.value)}
                  required
                  className="w-full px-3 py-2 rounded-button bg-bg/60 border border-white/10 text-sm text-text outline-none focus:border-accent/50"
                  placeholder="e.g. Sunrise Mart"
                />
              </label>
              <label className="block">
                <span className="text-xs text-muted mb-1 block">Address *</span>
                <input
                  value={form.address}
                  onChange={(e) => onChange('address', e.target.value)}
                  required
                  className="w-full px-3 py-2 rounded-button bg-bg/60 border border-white/10 text-sm text-text outline-none focus:border-accent/50"
                  placeholder="Street, city"
                />
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block">
                  <span className="text-xs text-muted mb-1 block">Contact person</span>
                  <input
                    value={form.contactPerson}
                    onChange={(e) => onChange('contactPerson', e.target.value)}
                    className="w-full px-3 py-2 rounded-button bg-bg/60 border border-white/10 text-sm text-text outline-none focus:border-accent/50"
                    placeholder="Optional"
                  />
                </label>
                <label className="block">
                  <span className="text-xs text-muted mb-1 block">Phone</span>
                  <input
                    value={form.phone}
                    onChange={(e) => onChange('phone', e.target.value)}
                    className="w-full px-3 py-2 rounded-button bg-bg/60 border border-white/10 text-sm text-text outline-none focus:border-accent/50"
                    placeholder="Optional"
                  />
                </label>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block">
                  <span className="text-xs text-muted mb-1 block">Latitude *</span>
                  <input
                    type="number"
                    step="any"
                    value={form.latitude}
                    onChange={(e) => onChange('latitude', e.target.value)}
                    required
                    className="w-full px-3 py-2 rounded-button bg-bg/60 border border-white/10 text-sm text-text outline-none focus:border-accent/50"
                    placeholder="e.g. 24.8607"
                  />
                </label>
                <label className="block">
                  <span className="text-xs text-muted mb-1 block">Longitude *</span>
                  <input
                    type="number"
                    step="any"
                    value={form.longitude}
                    onChange={(e) => onChange('longitude', e.target.value)}
                    required
                    className="w-full px-3 py-2 rounded-button bg-bg/60 border border-white/10 text-sm text-text outline-none focus:border-accent/50"
                    placeholder="e.g. 67.0011"
                  />
                </label>
              </div>
              <p className="text-[11px] text-muted">
                Location is stored as GeoJSON Point (longitude, latitude).
              </p>

              {formError && (
                <div className="rounded-button border border-red-400/30 bg-red-500/10 px-3 py-2 text-sm text-red-200">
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
                  className="px-4 py-2 rounded-button bg-accent text-white text-sm font-medium hover:bg-accent/90 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {mutation.isPending ? 'Creating...' : 'Create shop'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
