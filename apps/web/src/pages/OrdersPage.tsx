import { useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { ReceiptText, ShoppingBag, Store } from 'lucide-react';
import { getManagerAgents, getOrders, type Order, type AgentSummary } from '../lib/api/endpoints';
import * as XLSX from 'xlsx';
import {
  PageHeader,
  StatCard,
  EmptyState,
  Drawer,
  StatusBadge,
  stagger,
  fadeUp,
} from '../components/ui';
import { Download } from 'lucide-react';
import { createSocket } from '../lib/socket';

function fmtMoney(n: number) {
  return new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 2,
  }).format(n);
}
function fmtTime(iso: string) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString();
}

function exportToExcel(orders: Order[]) {
  const worksheetData = [
    ['Order', 'Agent', 'Items', 'Total', 'Placed', 'Status'],
    ...orders.map((o: Order) => [
      o._id.slice(-8),
      o.agentId.slice(-6),
      o.items?.length ?? 0,
      o.totalAmount,
      o.placedAt ? new Date(o.placedAt).toLocaleString() : '',
      o.status,
    ]),
  ];

  const worksheet = XLSX.utils.aoa_to_sheet(worksheetData);
  const workbook = { Sheets: { data: worksheet }, SheetNames: ['Orders'] };
  const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'buffer' });
  const blob = new Blob([excelBuffer], { type: 'application/octet-stream' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'orders.xlsx';
  a.click();
  URL.revokeObjectURL(url);
}

export function OrdersPage() {
  const qc = useQueryClient();
  const {
    data: orders = [],
    isLoading,
    isError,
  } = useQuery({ queryKey: ['orders'], queryFn: getOrders, refetchInterval: 30000 });
  const { data: agentsResponse = [] } = useQuery({
    queryKey: ['manager-agents'],
    queryFn: getManagerAgents,
  });
  const [selected, setSelected] = useState<Order | null>(null);

  useEffect(() => {
    const socket = createSocket();
    socket.connect();
    const onPlaced = () => {
      void qc.invalidateQueries({ queryKey: ['orders'] });
    };
    socket.on('order:placed', onPlaced);
    return () => {
      socket.off('order:placed', onPlaced);
      socket.disconnect();
    };
  }, [qc]);

  const agentNameById = useMemo(
    () => new Map(agentsResponse.map((a: AgentSummary) => [a.id, a.name])),
    [agentsResponse],
  );
  const total = orders.reduce((s, o) => s + (o.totalAmount || 0), 0);
  const agentName = (id: string) => agentNameById.get(id) || `Agent ${id.slice(-6)}`;
  const shopName = (o: Order) =>
    typeof o.shopId === 'object' ? o.shopId.name || o.shopId._id.slice(-6) : o.shopId.slice(-6);
  const shopAddress = (o: Order) => (typeof o.shopId === 'object' ? o.shopId.address || '—' : '—');

  return (
    <div>
      <PageHeader title="Orders" subtitle="Recent orders placed by field agents." />
      <div className="grid gap-4 sm:grid-cols-3 mb-6">
        <StatCard label="Orders" value={orders.length} />
        <StatCard label="Total value" value={fmtMoney(total)} />
        <StatCard label="Status" value="Live" hint="Updates on order:placed" />
      </div>

      <div className="mb-4">
        <button
          onClick={() => exportToExcel(orders)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-button border border-primary/30 text-primary text-sm font-medium hover:bg-primary/10 transition-colors"
        >
          <Download size={15} className="transition-transform duration-200 group-hover:scale-110" />{' '}
          Export to Excel
        </button>
      </div>

      <div className="glass rounded-card shadow-card overflow-hidden">
        <div className="px-4 py-3 border-b border-primary/20 flex items-center gap-2">
          <ShoppingBag size={15} className="text-primary" />
          <span className="text-sm font-medium">Order feed</span>
          <span className="ml-auto text-[11px] text-muted">Click a row for details</span>
        </div>
        {isLoading && <div className="p-4 text-sm text-muted">Loading orders...</div>}
        {isError && <div className="p-4 text-sm text-red-300">Failed to load orders.</div>}
        {!isLoading && !isError && orders.length === 0 && (
          <div className="p-4">
            <EmptyState title="No orders yet" detail="Orders will appear when agents place them." />
          </div>
        )}
        {!isLoading && !isError && orders.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-muted border-b border-primary/20">
                  <th className="px-4 py-3 font-medium">Order</th>
                  <th className="px-4 py-3 font-medium">Agent</th>
                  <th className="px-4 py-3 font-medium">Items</th>
                  <th className="px-4 py-3 font-medium">Total</th>
                  <th className="px-4 py-3 font-medium">Placed</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <motion.tbody
                variants={stagger}
                initial="hidden"
                animate="show"
                className="divide-y divide-primary/20"
              >
                {orders.map((o: Order) => (
                  <motion.tr
                    key={o._id}
                    variants={fadeUp}
                    onClick={() => setSelected(o)}
                    className="cursor-pointer transition-all duration-200 hover:bg-primary/5 origin-left"
                  >
                    <td className="px-4 py-3 font-mono text-xs text-muted">{o._id.slice(-8)}</td>
                    <td className="px-4 py-3 text-text">{agentName(o.agentId)}</td>
                    <td className="px-4 py-3 text-muted">{o.items?.length ?? 0}</td>
                    <td className="px-4 py-3 text-text font-medium">{fmtMoney(o.totalAmount)}</td>
                    <td className="px-4 py-3 text-muted text-xs">{fmtTime(o.placedAt)}</td>
                    <td className="px-4 py-3">
                      <StatusBadge value={o.status} />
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
        title={selected ? `Order #${selected._id.slice(-8)}` : 'Order'}
        subtitle="Order details and item breakdown"
      >
        {selected && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-card bg-white/[0.03] border border-primary/20 p-3">
                <p className="text-[11px] text-muted mb-1">Order ID</p>
                <p className="text-sm font-mono text-text break-all">{selected._id}</p>
              </div>
              <div className="rounded-card bg-white/[0.03] border border-primary/20 p-3">
                <p className="text-[11px] text-muted mb-1">Status</p>
                <StatusBadge value={selected.status} />
              </div>
              <div className="rounded-card bg-white/[0.03] border border-primary/20 p-3">
                <p className="text-[11px] text-muted mb-1">Agent</p>
                <p className="text-sm text-text">{agentName(selected.agentId)}</p>
                <p className="text-[11px] text-muted font-mono mt-0.5">{selected.agentId}</p>
              </div>
              <div className="rounded-card bg-white/[0.03] border border-primary/20 p-3">
                <p className="text-[11px] text-muted mb-1">Placed</p>
                <p className="text-sm text-text">{fmtTime(selected.placedAt)}</p>
              </div>
            </div>

            <div className="rounded-card border border-primary/20 bg-white/[0.03] p-4">
              <div className="flex items-center gap-2 mb-3">
                <ReceiptText size={14} className="text-primary" />
                <span className="text-sm font-medium text-text">Shop details</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <p className="text-[11px] text-muted mb-1">Shop name</p>
                  <p className="text-sm text-text">{shopName(selected)}</p>
                </div>
                <div>
                  <p className="text-[11px] text-muted mb-1">Address</p>
                  <p className="text-sm text-text">{shopAddress(selected)}</p>
                </div>
              </div>
            </div>

            <div className="rounded-card border border-primary/20 overflow-hidden">
              <div className="px-4 py-3 border-b border-primary/20 flex items-center gap-2 bg-primary/5">
                <ReceiptText size={14} className="text-primary" />
                <span className="text-sm font-medium">Items</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs text-muted border-b border-primary/20">
                      <th className="px-4 py-2.5 font-medium">SKU</th>
                      <th className="px-4 py-2.5 font-medium">Product</th>
                      <th className="px-4 py-2.5 font-medium">Qty</th>
                      <th className="px-4 py-2.5 font-medium">Unit</th>
                      <th className="px-4 py-2.5 font-medium text-right">Line total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-primary/20">
                    {(selected.items || []).map((it, i) => (
                      <tr key={`${it.sku}-${i}`}>
                        <td className="px-4 py-2.5 font-mono text-[11px] text-muted">{it.sku}</td>
                        <td className="px-4 py-2.5 text-text">{it.name}</td>
                        <td className="px-4 py-2.5 text-muted">{it.qty}</td>
                        <td className="px-4 py-2.5 text-muted">{fmtMoney(it.unitPrice)}</td>
                        <td className="px-4 py-2.5 text-text font-medium text-right">
                          {fmtMoney(it.qty * it.unitPrice)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}
