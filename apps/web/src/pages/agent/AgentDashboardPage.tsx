import { useQuery } from '@tanstack/react-query';
import { useMemo, useState, type ReactNode } from 'react';
import {
  CalendarDays,
  ClipboardCheck,
  Clock3,
  FileText,
  MapPin,
  ShoppingCart,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import {
  getAgentDashboard,
  type AgentDashboard,
  type AgentPeriod,
  type AgentSeriesPoint,
} from '../../lib/api/endpoints';
import { getApiErrorMessage } from '../../lib/api/http';
import { EmptyState, PageHeader, StatCard, StatusBadge } from '../../components/ui';

const PERIODS: { key: AgentPeriod; label: string }[] = [
  { key: 'week', label: 'Week' },
  { key: 'month', label: 'Month' },
  { key: 'year', label: 'Year' },
];

function fmtNumber(value: number) {
  return Number(value || 0).toLocaleString();
}

function fmtMoney(value: number) {
  return `Rs ${fmtNumber(value)}`;
}

function fmtTime(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}

function fmtChange(value: number | null) {
  if (value === null) return 'No prior data';
  if (value === 0) return 'Same as prior period';
  return `${value > 0 ? '+' : ''}${value}% vs prior period`;
}

function ChartCard({
  title,
  subtitle,
  legend,
  children,
}: {
  title: string;
  subtitle: string;
  legend: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="glass rounded-card p-5 shadow-card">
      <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
        <div>
          <h2 className="font-heading text-base font-semibold text-text">{title}</h2>
          <p className="text-xs text-muted mt-1">{subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted">{legend}</div>
      </div>
      {children}
    </section>
  );
}

function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="h-2 w-2 rounded-full" style={{ background: color }} />
      {label}
    </span>
  );
}

function RevenueChart({ points }: { points: AgentSeriesPoint[] }) {
  const width = 680;
  const height = 220;
  const left = 36;
  const right = 16;
  const top = 16;
  const bottom = 34;
  const chartHeight = height - top - bottom;
  const chartWidth = width - left - right;
  const max = Math.max(...points.map((point) => point.revenue), 1);
  const coordinates = points.map((point, index) => ({
    x: points.length === 1 ? left : left + (index * chartWidth) / (points.length - 1),
    y: top + chartHeight - (point.revenue / max) * chartHeight,
  }));
  const line = coordinates.map((point) => `${point.x},${point.y}`).join(' ');
  const area = coordinates.length
    ? `M ${coordinates[0].x} ${top + chartHeight} L ${coordinates
        .map((point) => `${point.x} ${point.y}`)
        .join(' L ')} L ${coordinates[coordinates.length - 1].x} ${top + chartHeight} Z`
    : '';
  const labelStep = points.length > 12 ? Math.ceil(points.length / 8) : 1;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-full h-56"
      role="img"
      aria-label="Revenue trend"
    >
      <defs>
        <linearGradient id="agent-revenue-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--nf-primary)" stopOpacity="0.35" />
          <stop offset="100%" stopColor="var(--nf-primary)" stopOpacity="0" />
        </linearGradient>
      </defs>
      {[0, 0.5, 1].map((ratio) => {
        const y = top + chartHeight * ratio;
        return (
          <g key={ratio}>
            <line
              x1={left}
              x2={width - right}
              y1={y}
              y2={y}
              stroke="var(--nf-border)"
              strokeDasharray="4 5"
            />
            <text x={left - 8} y={y + 4} textAnchor="end" fontSize="10" fill="var(--nf-muted)">
              {fmtNumber(Math.round(max * (1 - ratio)))}
            </text>
          </g>
        );
      })}
      {area && <path d={area} fill="url(#agent-revenue-fill)" />}
      <polyline
        points={line}
        fill="none"
        stroke="var(--nf-primary)"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      {coordinates.map((point, index) => (
        <circle key={points[index].key} cx={point.x} cy={point.y} r="3" fill="var(--nf-accent)" />
      ))}
      {points.map((point, index) =>
        index % labelStep === 0 || index === points.length - 1 ? (
          <text
            key={point.key}
            x={coordinates[index].x}
            y={height - 10}
            textAnchor="middle"
            fontSize="10"
            fill="var(--nf-muted)"
          >
            {point.label}
          </text>
        ) : null,
      )}
    </svg>
  );
}

function ActivityBars({ points }: { points: AgentSeriesPoint[] }) {
  const width = 680;
  const height = 220;
  const left = 34;
  const right = 16;
  const top = 16;
  const bottom = 34;
  const chartHeight = height - top - bottom;
  const chartWidth = width - left - right;
  const max = Math.max(...points.flatMap((point) => [point.visits, point.orders]), 1);
  const groupWidth = chartWidth / Math.max(points.length, 1);
  const barWidth = Math.max(4, Math.min(14, groupWidth / 3));
  const labelStep = points.length > 12 ? Math.ceil(points.length / 8) : 1;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-full h-56"
      role="img"
      aria-label="Visits and orders by period"
    >
      {[0, 0.5, 1].map((ratio) => {
        const y = top + chartHeight * ratio;
        return (
          <g key={ratio}>
            <line
              x1={left}
              x2={width - right}
              y1={y}
              y2={y}
              stroke="var(--nf-border)"
              strokeDasharray="4 5"
            />
            <text x={left - 8} y={y + 4} textAnchor="end" fontSize="10" fill="var(--nf-muted)">
              {fmtNumber(Math.round(max * (1 - ratio)))}
            </text>
          </g>
        );
      })}
      {points.map((point, index) => {
        const center = left + groupWidth * index + groupWidth / 2;
        const visitHeight = (point.visits / max) * chartHeight;
        const orderHeight = (point.orders / max) * chartHeight;
        return (
          <g key={point.key}>
            <rect
              x={center - barWidth - 1}
              y={top + chartHeight - visitHeight}
              width={barWidth}
              height={visitHeight}
              rx="3"
              fill="var(--nf-primary)"
            />
            <rect
              x={center + 1}
              y={top + chartHeight - orderHeight}
              width={barWidth}
              height={orderHeight}
              rx="3"
              fill="var(--nf-accent)"
            />
            {index % labelStep === 0 || index === points.length - 1 ? (
              <text
                x={center}
                y={height - 10}
                textAnchor="middle"
                fontSize="10"
                fill="var(--nf-muted)"
              >
                {point.label}
              </text>
            ) : null}
          </g>
        );
      })}
    </svg>
  );
}

function HoursChart({ points }: { points: AgentSeriesPoint[] }) {
  const width = 680;
  const height = 180;
  const left = 32;
  const right = 16;
  const top = 16;
  const bottom = 30;
  const chartHeight = height - top - bottom;
  const chartWidth = width - left - right;
  const max = Math.max(...points.map((point) => point.hours), 1);
  const coordinates = points.map((point, index) => ({
    x: points.length === 1 ? left : left + (index * chartWidth) / (points.length - 1),
    y: top + chartHeight - (point.hours / max) * chartHeight,
  }));
  const line = coordinates.map((point) => `${point.x},${point.y}`).join(' ');
  const labelStep = points.length > 12 ? Math.ceil(points.length / 8) : 1;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-full h-44"
      role="img"
      aria-label="Working hours trend"
    >
      <line
        x1={left}
        x2={width - right}
        y1={top + chartHeight}
        y2={top + chartHeight}
        stroke="var(--nf-border)"
      />
      {[0.5, 1].map((ratio) => (
        <line
          key={ratio}
          x1={left}
          x2={width - right}
          y1={top + chartHeight * (1 - ratio)}
          y2={top + chartHeight * (1 - ratio)}
          stroke="var(--nf-border)"
          strokeDasharray="4 5"
        />
      ))}
      <polyline
        points={line}
        fill="none"
        stroke="var(--nf-success)"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      {coordinates.map((point, index) => (
        <circle
          key={points[index].key}
          cx={point.x}
          cy={point.y}
          r="2.8"
          fill="var(--nf-success)"
        />
      ))}
      {points.map((point, index) =>
        index % labelStep === 0 || index === points.length - 1 ? (
          <text
            key={point.key}
            x={coordinates[index].x}
            y={height - 8}
            textAnchor="middle"
            fontSize="10"
            fill="var(--nf-muted)"
          >
            {point.label}
          </text>
        ) : null,
      )}
    </svg>
  );
}

function StatusDonut({ dashboard }: { dashboard: AgentDashboard }) {
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const parts = [
    { label: 'Placed', value: dashboard.breakdown.orders.placed, color: 'var(--nf-primary)' },
    { label: 'Confirmed', value: dashboard.breakdown.orders.confirmed, color: 'var(--nf-success)' },
    { label: 'Cancelled', value: dashboard.breakdown.orders.cancelled, color: 'var(--nf-danger)' },
  ];
  const total = parts.reduce((sum, part) => sum + part.value, 0);
  let offset = 0;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <svg
        viewBox="0 0 140 140"
        className="h-44 w-44 shrink-0"
        role="img"
        aria-label="Order status breakdown"
      >
        <circle cx="70" cy="70" r={radius} fill="none" stroke="var(--nf-border)" strokeWidth="16" />
        <g transform="rotate(-90 70 70)">
          {parts.map((part) => {
            const length = total ? (part.value / total) * circumference : 0;
            const circle = (
              <circle
                key={part.label}
                cx="70"
                cy="70"
                r={radius}
                fill="none"
                stroke={part.color}
                strokeWidth="16"
                strokeDasharray={`${length} ${circumference - length}`}
                strokeDashoffset={-offset}
              />
            );
            offset += length;
            return circle;
          })}
        </g>
        <text
          x="70"
          y="66"
          textAnchor="middle"
          fontSize="22"
          fontWeight="700"
          fill="var(--nf-text)"
        >
          {fmtNumber(total)}
        </text>
        <text x="70" y="84" textAnchor="middle" fontSize="10" fill="var(--nf-muted)">
          orders
        </text>
      </svg>
      <div className="w-full space-y-3">
        {parts.map((part) => (
          <div key={part.label} className="flex items-center justify-between gap-4 text-sm">
            <LegendDot color={part.color} label={part.label} />
            <span className="text-text font-medium">{fmtNumber(part.value)}</span>
          </div>
        ))}
        <div className="flex items-center justify-between gap-4 text-sm border-t border-white/10 pt-3">
          <LegendDot color="var(--nf-accent)" label="Visit completion" />
          <span className="text-text font-medium">{dashboard.summary.completionRate}%</span>
        </div>
      </div>
    </div>
  );
}

function Comparison({ value }: { value: number | null }) {
  if (value === null) return <span className="text-[11px] text-muted">No prior data</span>;
  const positive = value >= 0;
  return (
    <span
      className={`inline-flex items-center gap-1 text-[11px] ${positive ? 'text-emerald-300' : 'text-red-300'}`}
    >
      {positive ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
      {fmtChange(value)}
    </span>
  );
}

export function AgentDashboardPage() {
  const [period, setPeriod] = useState<AgentPeriod>('week');
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['agent-dashboard', period],
    queryFn: () => getAgentDashboard(period),
  });

  const hasActivity = useMemo(() => {
    if (!data) return false;
    const s = data.summary;
    return s.visits + s.orders + s.reports + s.attendanceDays > 0;
  }, [data]);

  return (
    <div>
      <PageHeader
        title="My dashboard"
        subtitle="Your field activity, sales and working time."
        action={
          <div className="flex gap-2 flex-wrap">
            {PERIODS.map((option) => (
              <button
                key={option.key}
                onClick={() => setPeriod(option.key)}
                className={`px-4 py-2 rounded-button border transition-colors ${
                  period === option.key
                    ? 'border-primary bg-primary/15 text-text'
                    : 'border-border text-muted hover:text-text hover:bg-white/5'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        }
      />

      {isLoading && (
        <div className="glass rounded-card p-5 text-sm text-muted">Loading your dashboard...</div>
      )}
      {isError && (
        <div className="glass rounded-card p-5 mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-text">Could not load your dashboard.</p>
            <p className="text-xs text-muted mt-1">{getApiErrorMessage(error)}</p>
          </div>
          <button
            onClick={() => void refetch()}
            className="px-4 py-2 rounded-button border border-primary/40 text-primary"
          >
            Retry
          </button>
        </div>
      )}

      {data && (
        <>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4 mb-5">
            <StatCard
              label="Visits"
              value={data.summary.visits}
              hint={<Comparison value={data.comparison.visits} />}
              icon={<MapPin size={16} />}
            />
            <StatCard
              label="Orders"
              value={data.summary.orders}
              hint="Placed in this period"
              icon={<ShoppingCart size={16} />}
            />
            <StatCard
              label="Revenue"
              value={fmtMoney(data.summary.revenue)}
              hint="From your orders"
              icon={<Wallet size={16} />}
            />
            <StatCard
              label="Reports"
              value={data.summary.reports}
              hint={<Comparison value={data.comparison.reports} />}
              icon={<FileText size={16} />}
            />
            <StatCard
              label="Planned visits"
              value={data.summary.plannedVisits}
              hint={`${data.summary.completionRate}% completed`}
              icon={<ClipboardCheck size={16} />}
            />
            <StatCard
              label="Hours worked"
              value={data.summary.hoursWorked}
              hint={`${data.summary.attendanceDays} attendance days`}
              icon={<Clock3 size={16} />}
            />
            <StatCard
              label="Approved leave"
              value={data.summary.leaveDays}
              hint="Days in this period"
              icon={<CalendarDays size={16} />}
            />
            <StatCard
              label="Open check-ins"
              value={data.summary.openVisits}
              hint="Awaiting check-out"
              icon={<MapPin size={16} />}
            />
          </div>

          {!hasActivity && (
            <div className="mb-5">
              <EmptyState
                title="No activity in this period"
                detail="Check-ins, orders, reports and attendance will appear here as they are recorded."
              />
            </div>
          )}

          <div className="grid gap-5 xl:grid-cols-3 mb-5">
            <div className="xl:col-span-2">
              <ChartCard
                title="Revenue trend"
                subtitle="Your order value over the selected period"
                legend={<LegendDot color="var(--nf-primary)" label="Revenue" />}
              >
                <RevenueChart points={data.series} />
              </ChartCard>
            </div>
            <ChartCard
              title="Order status"
              subtitle="Real status mix from your orders"
              legend={<span>{fmtNumber(data.summary.orders)} total</span>}
            >
              <StatusDonut dashboard={data} />
            </ChartCard>
          </div>

          <div className="grid gap-5 xl:grid-cols-2 mb-5">
            <ChartCard
              title="Visits and orders"
              subtitle="Daily or monthly activity from your records"
              legend={
                <>
                  <LegendDot color="var(--nf-primary)" label="Visits" />
                  <LegendDot color="var(--nf-accent)" label="Orders" />
                </>
              }
            >
              <ActivityBars points={data.series} />
            </ChartCard>
            <ChartCard
              title="Working hours"
              subtitle="Calculated from attendance time-in and time-out"
              legend={<LegendDot color="var(--nf-success)" label="Hours" />}
            >
              <HoursChart points={data.series} />
            </ChartCard>
          </div>

          <section className="glass rounded-card p-5 shadow-card">
            <div className="flex items-start justify-between gap-4 mb-4">
              <div>
                <h2 className="font-heading text-base font-semibold text-text">Recent check-ins</h2>
                <p className="text-xs text-muted mt-1">Your latest shop visits in this period</p>
              </div>
              <Comparison value={data.comparison.visits} />
            </div>
            {data.recentActivity.length === 0 ? (
              <EmptyState
                title="No check-ins yet"
                detail="Your recent shop visits will appear here."
              />
            ) : (
              <div className="divide-y divide-white/5">
                {data.recentActivity.map((item) => (
                  <div
                    key={item.id}
                    className="py-3 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm text-text font-medium truncate">{item.shopName}</p>
                      <p className="text-[11px] text-muted mt-0.5">{fmtTime(item.checkInAt)}</p>
                    </div>
                    <StatusBadge value={item.checkOutAt ? 'completed' : 'open'} />
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
