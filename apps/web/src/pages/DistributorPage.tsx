import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { ReceiptText, ShoppingBag, Store, Route as RouteIcon, Users } from "lucide-react";
import { getOrders, getRoutes } from "../lib/api/endpoints";
import { useAuth } from "../lib/auth";
import { PageHeader, StatCard, EmptyState, stagger, fadeUp } from "../components/ui";

function fmtMoney(n: number) {
  return new Intl.NumberFormat(undefined, { style: "currency", currency: "USD", maximumFractionDigits: 2 }).format(n);
}
function fmtTime(iso: string) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString();
}

export function DistributorPage() {
  const { user } = useAuth();
  const qc = useQueryClient();

  const { data: orders = [], isLoading, isError } = useQuery({
    queryKey: ["distributor-orders"],
    queryFn: () => getOrders(),
    refetchInterval: 30000,
  });

  const { data: routes = [], isLoading: rLoading, isError: rError } = useQuery({
    queryKey: ["distributor-routes"],
    queryFn: () => getRoutes(),
    refetchInterval: 30000,
  });

  const distributorId = user?.distributorId || "";

  useEffect(() => {
    if (isError || rError) {
      console.error("Distributor page error", isError, rError);
    }
  }, [isError, rError]);

  const total = orders.reduce((s, o) => s + (o.totalAmount || 0), 0);

  const agentNames = useMemo(() => new Map(orders.map((o: any) => [String(o.agentId), o.agentId])), [orders]);

  useEffect(() => {
    if (isError || rError) {
      console.error("Distributor page error", isError, rError);
    }
  }, [isError, rError]);

  return (
    <div>
      <PageHeader title="Distributor Dashboard" subtitle="Overview of orders and routes assigned to your agents." />

      <div className="grid gap-4 sm:grid-cols-3 mb-6">
        <StatCard label="Orders" value={orders.length} />
        <StatCard label="Total value" value={fmtMoney(total)} />
        <StatCard label="Routes" value={routes.length} />
      </div>

      <div className="glass rounded-card shadow-card overflow-hidden">
        <div className="px-4 py-3 border-b border-white/10 flex items-center gap-2">
          <ReceiptText size={15} className="text-accent" />
          <span className="text-sm font-medium">Orders feed</span>
          <span className="ml-auto text-[11px] text-muted">Filter: All orders by agent</span>
        </div>
        {isLoading && <div className="p-4 text-sm text-muted">Loading orders...</div>}
        {isError && <div className="p-4 text-sm text-red-300">Failed to load orders.</div>}
        {!isLoading && !isError && orders.length === 0 && (
          <div className="p-4"><EmptyState title="No orders yet" detail="Orders will appear when agents place them." /></div>
        )}
        {!isLoading && !isError && orders.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-muted border-b border-white/10">
                  <th className="px-4 py-3 font-medium">Order</th>
                  <th className="px-4 py-3 font-medium">Agent</th>
                  <th className="px-4 py-3 font-medium">Items</th>
                  <th className="px-4 py-3 font-medium">Total</th>
                  <th className="px-4 py-3 font-medium">Placed</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <motion.tbody variants={stagger} initial="hidden" animate="show" className="divide-y divide-white/5">
                {orders.map((o: any) => (
                  <motion.tr key={o._id} variants={fadeUp} onClick={() => {}} className="cursor-pointer transition-all duration-200 hover:bg-white/[0.05] hover:scale-[1.01] origin-left">
                    <td className="px-4 py-3 font-mono text-xs text-muted">{o._id.slice(-8)}</td>
                    <td className="px-4 py-3 text-text">{agentNames.get(String(o.agentId)) || `Agent ${String(o.agentId).slice(-6)}`}</td>
                    <td className="px-4 py-3 text-muted">{o.items?.length ?? 0}</td>
                    <td className="px-4 py-3 text-text font-medium">{fmtMoney(o.totalAmount)}</td>
                    <td className="px-4 py-3 text-muted text-xs">{fmtTime(o.placedAt)}</td>
                    <td className="px-4 py-3"><span className="text-[11px] font-medium capitalize">{o.status}</span></td>
                  </motion.tr>
                ))}
              </motion.tbody>
            </table>
          </div>
        )}

        {!isLoading && !rError && routes.length === 0 && (
          <div className="p-4"><EmptyState title="No routes yet" detail="Routes will appear when managers assign them." /></div>
        )}
        {!isLoading && !rError && routes.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-muted border-b border-white/10">
                  <th className="px-4 py-3 font-medium">Route</th>
                  <th className="px-4 py-3 font-medium">Agent</th>
                  <th className="px-4 py-3 font-medium">Stops</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Date</th>
                </tr>
              </thead>
              <motion.tbody variants={stagger} initial="hidden" animate="show" className="divide-y divide-white/5">
                {routes.map((r: any) => {
                  const stopsCount = r.stops?.length ?? 0;
                  const agentId = typeof r.agentId === "object" ? (r.agentId as any)?._id || String(r.agentId) : String(r.agentId);
                  return (
                    <motion.tr key={r._id} variants={fadeUp} onClick={() => {}} className="cursor-pointer transition-all duration-200 hover:bg-white/[0.05] hover:scale-[1.01] origin-left">
                      <td className="px-4 py-3 font-mono text-xs text-muted">{r._id.slice(-8)}</td>
                      <td className="px-4 py-3 text-text">{agentId.slice(-6)}</td>
                      <td className="px-4 py-3 text-muted">{stopsCount}</td>
                      <td className="px-4 py-3"><span className="text-[11px] font-medium capitalize">{r.status || "pending"}</span></td>
                      <td className="px-4 py-3 text-muted text-xs">{fmtTime(r.date)}</td>
                    </motion.tr>
                  );
                })}
              </motion.tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}