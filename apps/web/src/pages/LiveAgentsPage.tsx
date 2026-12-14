import { useEffect, useMemo, useContext } from 'react';
import { AuthContext } from '../lib/auth';
import { Role } from '../lib/api/endpoints';
import { useQueryClient, useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { MapPin, Radio, RefreshCw, Wifi, MapPin as MapPinSolid } from 'lucide-react';
import { getLiveAgents, type LiveAgent, type Order } from '../lib/api/endpoints';
import { getOrders } from '../lib/api/endpoints';
import { PageHeader, StatCard, EmptyState, stagger, fadeUp } from '../components/ui';
import { createSocket } from '../lib/socket';
import { useAuth } from '../lib/auth';
import { getAccessToken } from '../lib/api/http';
import { AgentMap } from '../components/AgentMap';

function fmtTime(iso: string) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString();
}

export function LiveAgentsPage() {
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
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ['live-agents'],
    queryFn: getLiveAgents,
    refetchInterval: 30000,
  });

  const {
    data: orders = [],
    isLoading: oLoading,
    isError: oError,
  } = useQuery({
    queryKey: ['orders'],
    queryFn: getOrders,
    refetchInterval: 30000,
  });

  const heatmapData = useMemo(() => {
    const seen = new Set<string>();
    const uniqueOrders: Order[] = [];
    (orders || []).forEach((o) => {
      const key = o._id;
      if (!seen.has(key)) {
        seen.add(key);
        uniqueOrders.push(o);
      }
    });
    return uniqueOrders;
  }, [orders]);

  useEffect(() => {
    const socket = createSocket();
    socket.connect();
    const onCheckin = (payload: {
      agentId: string;
      location: { type: 'Point'; coordinates: [number, number] };
      checkInAt: string;
      shopId: string;
      visitId: string;
    }) => {
      qc.setQueryData<LiveAgent[]>(['live-agents'], (prev = []) => {
        const next = prev.filter((a) => a.agentId !== payload.agentId);
        const existing = prev.find((a) => a.agentId === payload.agentId);
        next.unshift({
          agentId: payload.agentId,
          name: existing?.name ?? 'Agent',
          phone: existing?.phone ?? null,
          lastCheckInAt: payload.checkInAt,
          lastLocation: { type: 'Point', coordinates: payload.location.coordinates },
          lastShopId: payload.shopId,
          lastVisitId: payload.visitId,
        });
        return next;
      });
      void qc.invalidateQueries({ queryKey: ['live-agents'] });
    };
    socket.on('agent:checkin', onCheckin);
    return () => {
      socket.off('agent:checkin', onCheckin);
      socket.disconnect();
    };
  }, [qc]);

  const hasToken = Boolean(getAccessToken());

  // Build a map of agent info from orders for today
  const todayOrders = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    return orders
      .filter((o) => o.date && o.date.startsWith(today.split('-').join('/')))
      .sort((a, b) => (b.totalAmount ?? 0) - (a.totalAmount ?? 0));
  }, [orders]);

  return (
    <div>
      <PageHeader
        title="Live agents"
        subtitle="Latest agent check-ins from the last 8 hours."
        action={
          <div className="flex items-center gap-2 flex-wrap">
            <label className="inline-flex items-center gap-2 px-3 py-2 rounded-button border border-white/10 bg-surface/60 text-sm text-muted">
              <MapPinSolid size={15} />
              <input
                type="date"
                value={/* today's date */}
                disabled
                className="bg-transparent text-text outline-none text-sm"
              />
            </label>
            <button
              onClick={() => void refetch()}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-button border border-white/10 text-sm text-muted hover:text-text hover:bg-white/5"
            >
              <RefreshCw size={15} className={isFetching ? 'animate-spin' : ''} />
              Refresh
            </button>
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3 mb-6">
        <StatCard label="Active agents" value={agents.length} hint="With recent check-in" />
        <StatCard
          label="Realtime"
          value="Socket.IO"
          hint={hasToken ? 'Connected with auth token' : 'Awaiting session'}
        />
        <StatCard label="Geofence" value="100 m" hint="Server-enforced on check-in" />
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        <div className="lg:col-span-3 glass rounded-card shadow-card overflow-hidden min-h-[420px]">
          <div className="px-4 py-3 border-b border-primary/20 flex items-center gap-2">
            <MapPinSolid size={15} className="text-primary" />
            <span className="text-sm font-medium">Live map</span>
          </div>
          <div className="h-[420px]">
            <AgentMap agents={agents} heatmapOrders={heatmapData} showDots={true} />
          </div>
        </div>

        <div className="lg:col-span-2 glass rounded-card shadow-card overflow-hidden">
          <div className="px-4 py-3 border-b border-primary/20 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <MapPinSolid size={15} className="text-primary" />
              <span className="text-sm font-medium">Active agents</span>
            </div>
            <span className="text-[11px] text-muted">{agents.length} live</span>
          </div>

          <motion.div
            variants={stagger}
            initial="hidden"
            animate="show"
            className="p-3 space-y-2 max-h-[420px] overflow-auto"
          >
            {isLoading && <div className="p-3 text-sm text-muted">Loading agents...</div>}
            {isError && <div className="p-3 text-sm text-red-300">Failed to load live agents.</div>}
            {!isLoading && !isError && agents.length === 0 && (
              <div className="p-2">
                <EmptyState
                  title="No active agents"
                  detail="Agents appear here after a GPS-verified check-in."
                />
              </div>
            )}
            {agents.map((a) => {
              const todayOrder = todayOrders.find((o) => o.agentId === a.agentId);
              const todayVisits = (todayOrder?.visits || []).length;
              const todaySales = todayOrder?.totalAmount ?? 0;

              return (
                <motion.div
                  key={a.agentId}
                  variants={fadeUp}
                  whileHover={{ y: -2, scale: 1.01 }}
                  transition={{ type: 'spring', stiffness: 320, damping: 24 }}
                  className="rounded-xl border border-primary/20 bg-white/[0.04] backdrop-blur-md p-3.5 shadow-[0_8px_20px_rgba(0,0,0,0.18)] hover:bg-white/[0.07] hover:border-primary/20 transition-colors"
                >
                  <div className="flex items-start gap-3">
                    <div className="relative mt-1">
                      {/* Green dot for active agent */}
                      <span className="absolute inline-flex h-3 w-3 rounded-full bg-green-500 opacity-80 animate-ping shrink-0" />
                      <span className="relative inline-flex h-3 w-3 rounded-full bg-green-500 shadow-[0_0_10px_rgba(34, 197, 94, 0.9)]" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-semibold text-text truncate">{a.name}</p>
                        <span className="ml-auto inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-full bg-green-100 text-green-600 border border-green-600 shrink-0">
                          <span className="h-1.5 w-1.5 rounded-full bg-green-500" />
                          Live
                        </span>
                      </div>
                      <p className="text-[11px] text-muted mt-1">
                        Last check-in:{' '}
                        <span className="text-text/80">{fmtTime(a.lastCheckInAt)}</span>
                      </p>
                      <p className="text-[11px] text-muted mt-1.5 font-mono flex items-center gap-1.5 truncate">
                        <MapPin size={11} className="text-primary/80 shrink-0" />
                        {a.lastLocation?.coordinates?.[1]?.toFixed(5)},{' '}
                        {a.lastLocation?.coordinates?.[0]?.toFixed(5)}
                      </p>
                      <div className="mt-2">
                        <div className="flex items-center gap-2 text-sm">
                          <span className="flex items-center gap-1">
                            <MapPin size={12} className="text-green-500 shrink-0" />
                            Visits: {todayVisits}
                          </span>
                          <span className="flex items-center gap-1">
                            <ShoppingCart size={12} className="text-green-500 shrink-0" />
                            Sales: ${fmt(todaySales)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </motion.div>
        </div>
      </div>
    </div>
  );
}
