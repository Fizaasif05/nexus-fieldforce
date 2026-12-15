import { PageHeader, EmptyState } from '../../components/ui';

export function AgentAttendancePage() {
  return (
    <div>
      <PageHeader title="Attendance" subtitle="Time in, time out and daily work history." />
      <EmptyState
        title="Attendance will appear here"
        detail="Time tracking is being connected to the attendance API."
      />
    </div>
  );
}
