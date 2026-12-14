import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ClipboardList,
  DollarSign,
  FileText,
  MapPin,
  ShoppingCart,
  UserCheck,
  Users,
} from 'lucide-react';
import { getManagerDashboard } from '../lib/api/endpoints';
import { PageHeader, StatCard, EmptyState, stagger, fadeUp } from '../components/ui';
import { useAuth } from '../lib/auth';

function fmtMoney(v: number) {
  return `Rs ${Number(v || 0).toLocaleString()}`;
}
function fmtTime(iso: string) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString();
}

export function DashboardPage() {
  const { user } = useAuth();
  const { data, isLoading, isError } = useQuery({
    queryKey: ['manager-dashboard'],
    queryFn: getManagerDashboard,
    refetchInterval: 30000,
  });

  const greeting = (() => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 18) return 'Good afternoon';
    return 'Good evening';
  })();

  return (
    <div>
      {data && data.pendingVisits > 0 && (
        <div className="mb-4 rounded-card border border-warning/30 bg-warning/10 px-4 py-3 text-sm text-warning-200 flex items-center gap-2">
          <AlertTriangle size={16} className="text-warning-300 shrink-0" />
          <span>
            <span className="font-semibold">{data.pendingVisits}</span> pending visit
            {data.pendingVisits === 1 ? '' : 's'} today. Follow up with field agents.
          </span>
        </div>
      )}

      <PageHeader
        title={`${greeting}, ${user?.name?.split(' ')[0] || 'Manager'}`}
        subtitle="Here's your field operations snapshot for today."
      />

      {isLoading && (
        <div className="glass rounded-card p-4 text-sm text-muted">Loading dashboard...</div>
      )}
      {isError && (
        <div className="glass rounded-card p-4 text-sm text-red-300">Failed to load dashboard.</div>
      )}

      {data && (
        <>
          <motion.div
            variants={stagger}
            initial="hidden"
            animate="show"
            className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4 mb-6"
          >
            <motion.div variants={fadeUp}>
              <StatCard
                label="Active agents"
                value={data.totalActiveAgents}
                hint={`${data.totalAgents} total`}
                icon={<Users size={16} />}
              />
            </motion.div>
            <motion.div variants={fadeUp}>
              <StatCard
                label="Visits (done/planned)"
                value={`${data.visitsDone}/${data.visitsPlanned}`}
                hint="Today"
                icon={<UserCheck size={16} />}
              />
            </motion.div>
            <motion.div variants={fadeUp}>
              <StatCard
                label="Orders today"
                value={data.ordersToday}
                hint="Placed today"
                icon={<ShoppingCart size={16} />}
              />
            </motion.div>
            <motion.div variants={fadeUp}>
              <StatCard
                label="Total revenue"
                value={fmtMoney(data.totalRevenue)}
                hint="Today"
                icon={<DollarSign size={16} />}
              />
            </motion.div>
            <motion.div variants={fadeUp}>
              <StatCard
                label="Pending visits"
                value={data.pendingVisits}
                hint={data.pendingVisits > 0 ? 'Needs attention' : 'All clear'}
                icon={<MapPin size={16} />}
              />
            </motion.div>
            <motion.div variants={fadeUp}>
              <StatCard
                label="Reports submitted"
                value={data.reportsSubmitted}
                hint="Today"
                icon={<FileText size={16} />}
              />
            </motion.div>
            <motion.div variants={fadeUp}>
              <StatCard
                label="Geofence rejects"
                value={data.geofenceRejects}
                hint="Today"
                icon={<AlertTriangle size={16} />}
              />
            </motion.div>
            <motion.div variants={fadeUp}>
              <StatCard
                label="Completion"
                value={
                  data.visitsPlanned
                    ? `${Math.round((data.visitsDone / data.visitsPlanned) * 100)}%`
                    : '0%'
                }
                hint="Visits completed"
                icon={<ClipboardList size={16} />}
              />
            </motion.div>
          </motion.div>

          <div className="glass rounded-card shadow-card overflow-hidden">
            <div className="px-4 py-3 border-b border-primary/20 flex items-center gap-2">
              <span className="text-sm font-medium">Recent activity</span>
              <span className="ml-auto text-[11px] text-muted">Last 10 check-ins</span>
            </div>
            {data.recentActivity.length === 0 ? (
              <div className="p-4">
                <EmptyState
                  title="No recent activity"
                  detail="Agent check-ins will appear here in real time."
                />
              </div>
            ) : (
              <div className="divide-y divide-white/5">
                {data.recentActivity.map((a) => (
                  <div
                    key={a.id}
                    className="px-4 py-3 flex items-center justify-between gap-4 hover:bg-primary/5"
                  >
                    <div className="min-w-0">
                      <p className="text-sm text-text truncate">
                        <span className="font-medium">{a.agentName}</span> checked in at{' '}
                        <span className="font-medium">{a.shopName}</span>
                      </p>
                      <p className="text-[11px] text-muted mt-0.5">{fmtTime(a.checkInAt)}</p>
                    </div>
                    <span className="text-[11px] px-2 py-1 rounded-full bg-accent/10 text-accent border border-accent/20 shrink-0">
                      Check-in
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

function ActivityIcon() {
  return (
    <span className="inline-flex h-5 w-5 items-center justify-center text-primary">
      <svg
        viewBox="0 0 24 24"
        width="15"
        height="15"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
      </svg>
    </span>
  );
}
