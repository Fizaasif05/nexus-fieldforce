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
import { useMemo } from 'react';

function fmtMoney(v: number) {
  return `Rs ${Number(v || 0).toLocaleString()}`;
}
function fmtTime(iso: string) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString();
}
function fmtDateRange(date: string | null, period: 'week' | 'month' | 'year') {
  if (!date) return '--';
  const d = new Date(date);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffDays = diffMs / (1000 * 60 * 60 * 24);
  if (period === 'week') {
    return `${Math.round(diffDays / 7)}w ago`;
  } else if (period === 'month') {
    return `${Math.round(diffDays / 30)}mo ago`;
  } else {
    return `${Math.round(diffDays / 365)}y ago`;
  }
}

export function DashboardPage() {
  const { user } = useAuth();
  const { data, isLoading, isError } = useQuery({
    queryKey: ['manager-dashboard'],
    queryFn: getManagerDashboard,
    refetchInterval: 30000,
  });

  const [period, setPeriod] = useState<'week' | 'month' | 'year'>('week');
  const greeting = (() => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 18) return 'Good afternoon';
    return 'Good evening';
  })();

  // Helper to format numbers with commas
  const fmt = (v: number) => Number(v || 0).toLocaleString();

  return (
    <div className="min-h-screen bg-background">
      <div className="mb-4">
        <PageHeader
          title={`Filter: ${period === 'week' ? 'Week' : period === 'month' ? 'Month' : 'Year'} `}
          subtitle="Select time period for analytics"
        />
        <div className="flex gap-2">
          <button
            onClick={() => setPeriod('week')}
            className="px-4 py-2 rounded-button border border-primary/30 text-primary hover:bg-primary/10 transition-colors"
          >
            Week
          </button>
          <button
            onClick={() => setPeriod('month')}
            className="px-4 py-2 rounded-button border border-primary/30 text-primary hover:bg-primary/10 transition-colors"
          >
            Month
          </button>
          <button
            onClick={() => setPeriod('year')}
            className="px-4 py-2 rounded-button border border-primary/30 text-primary hover:bg-primary/10 transition-colors"
          >
            Year
          </button>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 mb-6">
        {/* Summary Cards Column 1 */}
        <div>
          <StatCard
            label="Active agents"
            value={data?.totalActiveAgents ?? 0}
            hint={`${data?.totalAgents ?? 0} total`}
            icon={<Users size={16} />}
          />
          <StatCard
            label="Visits (done/planned)"
            value={`${data?.visitsDone ?? 0}/${data?.visitsPlanned ?? 0}`}
            hint="Today"
            icon={<UserCheck size={16} />}
          />
          <StatCard
            label="Orders today"
            value={data?.ordersToday ?? 0}
            hint="Placed today"
            icon={<ShoppingCart size={16} />}
          />
        </div>

        {/* Summary Cards Column 2 */}
        <div>
          <StatCard
            label="Total revenue"
            value={fmtMoney(data?.totalRevenue ?? 0)}
            hint="Today"
            icon={<DollarSign size={16} />}
          />
          <StatCard
            label="Pending visits"
            value={data?.pendingVisits ?? 0}
            hint={data?.pendingVisits > 0 ? 'Needs attention' : 'All clear'}
            icon={<MapPin size={16} />}
          />
          <StatCard
            label="Reports submitted"
            value={data?.reportsSubmitted ?? 0}
            hint="Today"
            icon={<FileText size={16} />}
          />
        </div>

        {/* Summary Cards Column 3 */}
        <div>
          <StatCard
            label="Geofence rejects"
            value={data?.geofenceRejects ?? 0}
            hint="Today"
            icon={<AlertTriangle size={16} />}
          />
          <StatCard
            label="Completion"
            value={
              data?.visitsPlanned > 0
                ? `${Math.round(((data?.visitsDone ?? 0) / data?.visitsPlanned) * 100)}%`
                : '0%'
            }
            hint="Visits completed"
            icon={<ClipboardList size={16} />}
          />
          <StatCard
            label="Active agents"
            value={data?.totalActiveAgents ?? 0}
            hint={`${data?.totalAgents ?? 0} total`}
            icon={<Users size={16} />}
          />
        </div>
      </div>

      {/* Graphs Section */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 mb-6">
        {/* Sales Trend Graph (Line) */}
        <div>
          <PageHeader title="Sales Trend" subtitle="Weekly sales performance" />
          {/* Simple line chart using SVG */}
          <div className="h-64 w-full rounded-md overflow-hidden bg-surface">
            <svg className="w-full h-full" viewBox="0 0 200 100" preserveAspectRatio="none">
              <path
                fill="none"
                stroke="primary"
                strokeWidth={2}
                d="M0,50 L50,20 L100,80 L150,30 L200,60"
              />
              <circle cx="0" cy="50" r="5" fill="primary" />
              <circle cx="50" cy="20" r="5" fill="primary" />
              <circle cx="100" cy="80" r="5" fill="primary" />
              <circle cx="150" cy="30" r="5" fill="primary" />
              <circle cx="200" cy="60" r="5" fill="primary" />
            </svg>
          </div>
          <div className="mt-2 text-sm text-muted">
            Q1: $${fmt(data?.salesThisWeek ?? 0)} • Q2: $${fmt(data?.salesLastWeek ?? 0)}
          </div>
        </div>

        {/* Visits & Orders Bar Chart */}
        <div>
          <PageHeader title="Visits & Orders" subtitle="Comparison this period vs last period" />
          <div className="h-64 w-full rounded-md overflow-hidden bg-surface">
            <svg className="w-full h-full" viewBox="0 0 200 100" preserveAspectRatio="none">
              <rect x="0" y="50" width="40" height="-(data?.visitsDone ?? 0)" fill="primary" />
              <rect x="50" y="50" width="40" height="-(data?.ordersToday ?? 0)" fill="accent" />
              <rect
                x="100"
                y="50"
                width="40"
                height="-(data?.visitsDoneLastWeek ?? 0)"
                fill="secondary"
              />
              <rect
                x="150"
                y="50"
                width="40"
                height="-(data?.ordersLastWeek ?? 0)"
                fill="secondary"
              />
            </svg>
          </div>
          <div className="mt-2 text-sm text-muted">
            Visits: ${fmt(data?.visitsDone ?? 0)} • Orders: ${fmt(data?.ordersToday ?? 0)}
          </div>
        </div>

        {/* Status Breakdown Donut */}
        <div>
          <PageHeader title="Status Breakdown" subtitle="Orders/Visits status distribution" />
          <div className="h-64 w-full rounded-md overflow-hidden bg-surface relative">
            <svg className="w-full h-full" viewBox="0 0 200 200" preserveAspectRatio="none">
              <circle
                cx="100"
                cy="100"
                r="80"
                fill="transparent"
                stroke="primary"
                strokeWidth={20}
                strokeDasharray={200}
                strokeDashoffset={
                  200 - ((data?.visitsDone ?? 0) / Math.max(data?.visitsPlanned ?? 1, 1)) * 200
                }
              />
              <text
                x="100"
                y="100"
                textAnchor="middle"
                dominantBaseline="middle"
                fontSize="20"
                fill="primary"
              >
                {Math.round(
                  ((data?.visitsDone ?? 0) / Math.max(data?.visitsPlanned ?? 1, 1)) * 100,
                )}
                %
              </text>
            </svg>
          </div>
          <div className="mt-2 text-sm text-muted">
            Done: ${fmt(data?.visitsDone ?? 0)} / Planned: ${fmt(data?.visitsPlanned ?? 0)}
          </div>
        </div>
      </div>

      {/* Activity History Section */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 mb-6">
        <div>
          <PageHeader title="Recent Activity" subtitle="Last 10 agent check-ins" />
          {isLoading && (
            <div className="glass rounded-card p-4 text-sm text-muted">Loading activity...</div>
          )}
          {isError && (
            <div className="glass rounded-card p-4 text-sm text-red-300">
              Failed to load activity.
            </div>
          )}
          {data && data.recentActivity.length === 0 ? (
            <div className="p-4">
              <EmptyState
                title="No recent activity"
                detail="Agent check-ins will appear here in real time."
              />
            </div>
          ) : (
            <div className="divide-y divide-white/5 max-h-80 overflow-auto">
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

        {/* Leaves Section */}
        <div>
          <PageHeader title="Leaves" subtitle="Apply or view leave status" />
          {isLoading && (
            <div className="glass rounded-card p-4 text-sm text-muted">Loading leaves...</div>
          )}
          {isError && (
            <div className="glass rounded-card p-4 text-sm text-red-300">
              Failed to load leaves.
            </div>
          )}
          {/* Leave application/form would go here */}
          <div className="p-4">
            <EmptyState
              title="Leave management"
              detail="Manager can approve/reject leaves. Apply for leave using dates and type."
            />
          </div>
        </div>

        {/* Profile Section */}
        <div>
          <PageHeader title="Profile" subtitle="Manager profile and settings" />
          <div className="p-4">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-primary to-accent/30 border border-primary/30 flex items-center justify-center">
                <span className="text-xl font-bold text-primary">
                  {user?.name?.split(' ')[0]?.charAt(0) || 'M'}
                </span>
              </div>
              <div>
                <p className="font-medium text-text">{user?.name || 'Manager'}</p>
                <p className="text-sm text-muted">Manager</p>
              </div>
            </div>
            <button className="mt-2 px-4 py-2 rounded-button border border-primary/30 text-primary hover:bg-primary/10 transition-colors">
              View full profile
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
