import { PageHeader, EmptyState } from '../components/ui';

export function ManagerLeavesPage() {
  return (
    <div>
      <PageHeader title="Leaves" subtitle="Review and decide on agent leave requests." />
      <EmptyState
        title="No leave requests loaded"
        detail="Leave approvals will be connected to the leaves API."
      />
    </div>
  );
}
