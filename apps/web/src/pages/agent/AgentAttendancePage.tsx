import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Clock3, LogIn, LogOut, Timer } from 'lucide-react';
import { clockIn, clockOut, getMyAttendance, type AttendanceRecord } from '../../lib/api/endpoints';
import { getApiErrorMessage } from '../../lib/api/http';
import { EmptyState, PageHeader, StatCard } from '../../components/ui';

function formatTime(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function formatDay(value: string) {
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString([], { day: '2-digit', month: 'short', year: 'numeric' });
}

function workedHours(record: AttendanceRecord) {
  if (!record.timeOut) return 0;
  const start = new Date(record.timeIn).getTime();
  const end = new Date(record.timeOut).getTime();
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return 0;
  return Math.round(((end - start) / 3600000) * 10) / 10;
}

export function AgentAttendancePage() {
  const queryClient = useQueryClient();
  const [days, setDays] = useState(30);
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['agent-attendance', days],
    queryFn: () => getMyAttendance({ limit: days }),
  });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['agent-attendance'] });
    void queryClient.invalidateQueries({ queryKey: ['agent-dashboard'] });
  };
  const inMutation = useMutation({ mutationFn: clockIn, onSuccess: invalidate });
  const outMutation = useMutation({ mutationFn: clockOut, onSuccess: invalidate });
  const actionError = inMutation.error ?? outMutation.error;
  const records = data?.records ?? [];
  const totalHours = records.reduce((sum, record) => sum + workedHours(record), 0);

  return (
    <div>
      <PageHeader
        title="Attendance"
        subtitle="Time in, time out and your daily work history."
        action={
          <div className="flex gap-2">
            {[7, 30].map((value) => (
              <button
                key={value}
                onClick={() => setDays(value)}
                className={`px-4 py-2 rounded-button border transition-colors ${
                  days === value
                    ? 'border-primary bg-primary/15 text-text'
                    : 'border-border text-muted hover:text-text hover:bg-white/5'
                }`}
              >
                {value} days
              </button>
            ))}
          </div>
        }
      />

      {actionError && (
        <div className="glass rounded-card p-4 mb-5 text-sm text-red-300">
          {getApiErrorMessage(actionError)}
        </div>
      )}
      {isError && (
        <div className="glass rounded-card p-4 mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-text">Could not load attendance.</p>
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

      <section className="glass rounded-card p-5 shadow-card mb-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs text-muted mb-1">Today</p>
            <p className="font-heading text-xl font-semibold text-text">
              {isLoading
                ? 'Loading...'
                : data?.today
                  ? formatDay(data.today.date)
                  : 'No time-in recorded'}
            </p>
            {data?.today && (
              <p className="text-sm text-muted mt-1">
                In {formatTime(data.today.timeIn)} ·{' '}
                {data.today.timeOut ? `Out ${formatTime(data.today.timeOut)}` : 'Still working'}
              </p>
            )}
          </div>
          <div className="flex gap-2">
            <button
              disabled={Boolean(data?.today) || inMutation.isPending}
              onClick={() => inMutation.mutate()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-button bg-primary text-white disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <LogIn size={16} /> Time in
            </button>
            <button
              disabled={!data?.today || Boolean(data?.today?.timeOut) || outMutation.isPending}
              onClick={() => outMutation.mutate()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-button border border-primary/40 text-primary disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <LogOut size={16} /> Time out
            </button>
          </div>
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-3 mb-5">
        <StatCard
          label="Days recorded"
          value={records.length}
          hint={`Last ${days} days`}
          icon={<Clock3 size={16} />}
        />
        <StatCard
          label="Total hours"
          value={Math.round(totalHours * 10) / 10}
          hint="From completed sessions"
          icon={<Timer size={16} />}
        />
        <StatCard
          label="Average hours"
          value={records.length ? Math.round((totalHours / records.length) * 10) / 10 : 0}
          hint="Per recorded day"
          icon={<Timer size={16} />}
        />
      </div>

      <section className="glass rounded-card p-5 shadow-card">
        <h2 className="font-heading text-base font-semibold text-text mb-4">Daily work history</h2>
        {isLoading && <p className="text-sm text-muted">Loading history...</p>}
        {!isLoading && records.length === 0 && (
          <EmptyState
            title="No attendance records"
            detail="Time in for your first working day to start history."
          />
        )}
        {records.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[11px] uppercase tracking-wide text-muted border-b border-white/10">
                  <th className="py-3 pr-4">Date</th>
                  <th className="py-3 pr-4">Time in</th>
                  <th className="py-3 pr-4">Time out</th>
                  <th className="py-3">Hours</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {records.map((record) => (
                  <tr key={record._id}>
                    <td className="py-3 pr-4 text-text">{formatDay(record.date)}</td>
                    <td className="py-3 pr-4 text-muted">{formatTime(record.timeIn)}</td>
                    <td className="py-3 pr-4 text-muted">
                      {record.timeOut ? formatTime(record.timeOut) : 'Open'}
                    </td>
                    <td className="py-3 text-text">{workedHours(record) || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
