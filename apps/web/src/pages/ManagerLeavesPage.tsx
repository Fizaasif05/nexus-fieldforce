import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { CalendarDays, CheckCircle2, Clock3, XCircle } from 'lucide-react';
import {
  getManagerLeaves,
  reviewLeave,
  type LeaveRequest,
  type LeaveStatus,
  type ReviewLeavePayload,
} from '../lib/api/endpoints';
import { getApiErrorMessage } from '../lib/api/http';
import { Drawer, EmptyState, PageHeader, StatCard, StatusBadge } from '../components/ui';

const FILTERS: { key: LeaveStatus | 'All'; label: string }[] = [
  { key: 'All', label: 'All' },
  { key: 'Pending', label: 'Pending' },
  { key: 'Approved', label: 'Approved' },
  { key: 'Rejected', label: 'Rejected' },
  { key: 'Cancelled', label: 'Cancelled' },
];

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString([], { day: '2-digit', month: 'short', year: 'numeric' });
}

function agentInfo(leave: LeaveRequest) {
  if (typeof leave.agentId === 'object') {
    return {
      name: leave.agentId.name || 'Agent',
      email: leave.agentId.email || '',
      phone: leave.agentId.phone || '',
    };
  }
  return { name: 'Agent', email: '', phone: '' };
}

export function ManagerLeavesPage() {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<LeaveStatus | 'All'>('Pending');
  const [target, setTarget] = useState<{
    leave: LeaveRequest;
    status: 'Approved' | 'Rejected';
  } | null>(null);
  const [note, setNote] = useState('');
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['manager-leaves', status],
    queryFn: () => getManagerLeaves(status === 'All' ? undefined : { status }),
  });

  const mutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: ReviewLeavePayload }) =>
      reviewLeave(id, payload),
    onSuccess: () => {
      setTarget(null);
      setNote('');
      void queryClient.invalidateQueries({ queryKey: ['manager-leaves'] });
      void queryClient.invalidateQueries({ queryKey: ['agent-leaves'] });
      void queryClient.invalidateQueries({ queryKey: ['agent-dashboard'] });
    },
  });

  const allLeaves = data ?? [];
  const pendingCount =
    status === 'Pending' || status === 'All'
      ? allLeaves.filter((leave) => leave.status === 'Pending').length
      : 0;

  return (
    <div>
      <PageHeader title="Leave approvals" subtitle="Review leave requests from your agents." />

      {mutation.error && (
        <div className="glass rounded-card p-4 mb-5 text-sm text-red-300">
          {getApiErrorMessage(mutation.error)}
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

      <div className="grid gap-4 md:grid-cols-3 mb-5">
        <StatCard
          label="Pending review"
          value={pendingCount}
          hint="In current filter"
          icon={<Clock3 size={16} />}
        />
        <StatCard
          label="Shown requests"
          value={allLeaves.length}
          hint="Real records only"
          icon={<CalendarDays size={16} />}
        />
        <StatCard
          label="Completed decisions"
          value={
            allLeaves.filter((leave) => leave.status === 'Approved' || leave.status === 'Rejected')
              .length
          }
          hint="In current filter"
          icon={<CheckCircle2 size={16} />}
        />
      </div>

      <section className="glass rounded-card p-5 shadow-card">
        <div className="flex flex-wrap gap-2 mb-4">
          {FILTERS.map((option) => (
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

        {isLoading && <p className="text-sm text-muted">Loading leave requests...</p>}
        {!isLoading && allLeaves.length === 0 && (
          <EmptyState
            title="No leave requests"
            detail="Agent leave requests will appear here for review."
          />
        )}
        {allLeaves.length > 0 && (
          <div className="space-y-3">
            {allLeaves.map((leave) => {
              const agent = agentInfo(leave);
              return (
                <div key={leave._id} className="rounded-card border border-white/10 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-medium text-text">{agent.name}</span>
                        <StatusBadge value={leave.status} />
                        <span className="text-[11px] text-muted capitalize">
                          {leave.type} leave
                        </span>
                      </div>
                      <p className="text-xs text-muted mt-1">
                        {formatDate(leave.startDate)} {' → '} {formatDate(leave.endDate)}
                      </p>
                      {agent.email && <p className="text-xs text-muted mt-1">{agent.email}</p>}
                      {agent.phone && <p className="text-xs text-muted">{agent.phone}</p>}
                      <p className="text-sm text-muted mt-2">{leave.reason}</p>
                      {leave.reviewNote && (
                        <p className="text-xs text-text/80 mt-2">Review note: {leave.reviewNote}</p>
                      )}
                    </div>
                    {leave.status === 'Pending' && (
                      <div className="flex gap-2">
                        <button
                          onClick={() => {
                            setTarget({ leave, status: 'Approved' });
                            setNote('');
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-button bg-primary text-white text-xs"
                        >
                          <CheckCircle2 size={14} /> Approve
                        </button>
                        <button
                          onClick={() => {
                            setTarget({ leave, status: 'Rejected' });
                            setNote('');
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-button border border-danger/40 text-danger text-xs"
                        >
                          <XCircle size={14} /> Reject
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <Drawer
        open={Boolean(target)}
        onClose={() => setTarget(null)}
        title={target?.status === 'Approved' ? 'Approve leave' : 'Reject leave'}
        subtitle={
          target
            ? `${formatDate(target.leave.startDate)} to ${formatDate(target.leave.endDate)}`
            : undefined
        }
      >
        {target && (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              mutation.mutate({
                id: target.leave._id,
                payload: { status: target.status, note: note || undefined },
              });
            }}
            className="space-y-4"
          >
            <div className="rounded-card border border-white/10 p-4">
              <p className="text-xs text-muted">Reason</p>
              <p className="text-sm text-text mt-1">{target.leave.reason}</p>
            </div>
            <label className="block">
              <span className="text-xs text-muted">Review note (optional)</span>
              <textarea
                value={note}
                onChange={(event) => setNote(event.target.value)}
                className="mt-1 w-full rounded-button px-3 py-2 text-sm min-h-28"
                maxLength={1000}
              />
            </label>
            <button
              type="submit"
              disabled={mutation.isPending}
              className="w-full px-4 py-2 rounded-button bg-primary text-white disabled:opacity-40"
            >
              {mutation.isPending ? 'Saving...' : `Confirm ${target.status.toLowerCase()}`}
            </button>
          </form>
        )}
      </Drawer>
    </div>
  );
}
