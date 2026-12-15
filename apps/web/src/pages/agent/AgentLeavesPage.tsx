import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { CalendarDays, CheckCircle2, Clock3, FilePlus2, XCircle } from 'lucide-react';
import {
  applyLeave,
  cancelLeave,
  getMyLeaves,
  type ApplyLeavePayload,
  type LeaveRequest,
  type LeaveStatus,
  type LeaveType,
} from '../../lib/api/endpoints';
import { getApiErrorMessage } from '../../lib/api/http';
import { Drawer, EmptyState, PageHeader, StatCard, StatusBadge } from '../../components/ui';

const STATUS_FILTERS: { key: LeaveStatus | 'All'; label: string }[] = [
  { key: 'All', label: 'All' },
  { key: 'Pending', label: 'Pending' },
  { key: 'Approved', label: 'Approved' },
  { key: 'Rejected', label: 'Rejected' },
  { key: 'Cancelled', label: 'Cancelled' },
];

const LEAVE_TYPES: { value: LeaveType; label: string }[] = [
  { value: 'casual', label: 'Casual' },
  { value: 'sick', label: 'Sick' },
  { value: 'annual', label: 'Annual' },
  { value: 'unpaid', label: 'Unpaid' },
];

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString([], { day: '2-digit', month: 'short', year: 'numeric' });
}

export function AgentLeavesPage() {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<LeaveStatus | 'All'>('All');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [form, setForm] = useState<ApplyLeavePayload>({
    type: 'casual',
    startDate: '',
    endDate: '',
    reason: '',
  });
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['agent-leaves', status],
    queryFn: () => getMyLeaves(status === 'All' ? undefined : { status }),
  });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['agent-leaves'] });
    void queryClient.invalidateQueries({ queryKey: ['manager-leaves'] });
    void queryClient.invalidateQueries({ queryKey: ['agent-dashboard'] });
  };
  const applyMutation = useMutation({
    mutationFn: applyLeave,
    onSuccess: () => {
      setDrawerOpen(false);
      setForm({ type: 'casual', startDate: '', endDate: '', reason: '' });
      invalidate();
    },
  });
  const cancelMutation = useMutation({ mutationFn: cancelLeave, onSuccess: invalidate });
  const mutationError = applyMutation.error ?? cancelMutation.error;
  const records = data?.records ?? [];

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (form.endDate < form.startDate) return;
    applyMutation.mutate(form);
  };

  const renderReviewer = (leave: LeaveRequest) => {
    if (!leave.reviewedBy) return null;
    const name = typeof leave.reviewedBy === 'object' ? leave.reviewedBy.name : undefined;
    return <span className="text-[11px] text-muted">Reviewed{name ? ` by ${name}` : ''}</span>;
  };

  return (
    <div>
      <PageHeader
        title="Leaves"
        subtitle="Apply for leave and track approvals."
        action={
          <button
            onClick={() => setDrawerOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-button bg-primary text-white"
          >
            <FilePlus2 size={16} /> Apply leave
          </button>
        }
      />

      {mutationError && (
        <div className="glass rounded-card p-4 mb-5 text-sm text-red-300">
          {getApiErrorMessage(mutationError)}
        </div>
      )}
      {isError && (
        <div className="glass rounded-card p-4 mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-text">Could not load leave requests.</p>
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

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4 mb-5">
        <StatCard
          label={`Total ${data?.summary.year ?? ''}`}
          value={data?.summary.total ?? 0}
          hint="Requests this year"
          icon={<CalendarDays size={16} />}
        />
        <StatCard
          label="Approved days"
          value={data?.summary.approvedDays ?? 0}
          hint="Inclusive days"
          icon={<CheckCircle2 size={16} />}
        />
        <StatCard
          label="Pending"
          value={data?.summary.pending ?? 0}
          hint="Awaiting decision"
          icon={<Clock3 size={16} />}
        />
        <StatCard
          label="Not approved"
          value={(data?.summary.rejected ?? 0) + (data?.summary.cancelled ?? 0)}
          hint="Rejected and cancelled"
          icon={<XCircle size={16} />}
        />
      </div>

      <div className="flex flex-wrap gap-2 mb-4">
        {STATUS_FILTERS.map((option) => (
          <button
            key={option.key}
            onClick={() => setStatus(option.key)}
            className={`px-3 py-1.5 rounded-full border text-xs transition-colors ${
              status === option.key
                ? 'border-primary bg-primary/15 text-text'
                : 'border-border text-muted hover:text-text hover:bg-white/5'
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>

      <section className="glass rounded-card p-5 shadow-card">
        <h2 className="font-heading text-base font-semibold text-text mb-4">Leave history</h2>
        {isLoading && <p className="text-sm text-muted">Loading leave requests...</p>}
        {!isLoading && records.length === 0 && (
          <EmptyState
            title="No leave requests"
            detail="Use Apply leave to submit your first request."
          />
        )}
        {records.length > 0 && (
          <div className="space-y-3">
            {records.map((leave) => (
              <div key={leave._id} className="rounded-card border border-white/10 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-medium text-text capitalize">
                        {leave.type} leave
                      </span>
                      <StatusBadge value={leave.status} />
                    </div>
                    <p className="text-xs text-muted mt-1">
                      {formatDate(leave.startDate)} {' → '} {formatDate(leave.endDate)}
                    </p>
                    <p className="text-sm text-muted mt-2">{leave.reason}</p>
                    {leave.reviewNote && (
                      <p className="text-xs text-text/80 mt-2">Note: {leave.reviewNote}</p>
                    )}
                    {renderReviewer(leave)}
                  </div>
                  {leave.status === 'Pending' && (
                    <button
                      disabled={cancelMutation.isPending}
                      onClick={() => cancelMutation.mutate(leave._id)}
                      className="px-3 py-1.5 rounded-button border border-danger/40 text-danger text-xs disabled:opacity-40"
                    >
                      Cancel request
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title="Apply for leave"
        subtitle="Your manager or distributor will review the request."
      >
        <form onSubmit={submit} className="space-y-4">
          <label className="block">
            <span className="text-xs text-muted">Leave type</span>
            <select
              value={form.type}
              onChange={(event) =>
                setForm((current) => ({ ...current, type: event.target.value as LeaveType }))
              }
              className="mt-1 w-full rounded-button px-3 py-2 text-sm"
              required
            >
              {LEAVE_TYPES.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="text-xs text-muted">Start date</span>
            <input
              type="date"
              value={form.startDate}
              min={new Date().toISOString().slice(0, 10)}
              onChange={(event) =>
                setForm((current) => ({ ...current, startDate: event.target.value }))
              }
              className="mt-1 w-full rounded-button px-3 py-2 text-sm"
              required
            />
          </label>
          <label className="block">
            <span className="text-xs text-muted">End date</span>
            <input
              type="date"
              value={form.endDate}
              min={form.startDate || new Date().toISOString().slice(0, 10)}
              onChange={(event) =>
                setForm((current) => ({ ...current, endDate: event.target.value }))
              }
              className="mt-1 w-full rounded-button px-3 py-2 text-sm"
              required
            />
          </label>
          <label className="block">
            <span className="text-xs text-muted">Reason</span>
            <textarea
              value={form.reason}
              onChange={(event) =>
                setForm((current) => ({ ...current, reason: event.target.value }))
              }
              className="mt-1 w-full rounded-button px-3 py-2 text-sm min-h-28"
              minLength={5}
              maxLength={1000}
              required
            />
          </label>
          {form.endDate < form.startDate && form.startDate && form.endDate && (
            <p className="text-xs text-red-300">End date must be on or after start date.</p>
          )}
          <button
            type="submit"
            disabled={applyMutation.isPending || form.endDate < form.startDate}
            className="w-full px-4 py-2 rounded-button bg-primary text-white disabled:opacity-40"
          >
            {applyMutation.isPending ? 'Submitting...' : 'Submit request'}
          </button>
        </form>
      </Drawer>
    </div>
  );
}
