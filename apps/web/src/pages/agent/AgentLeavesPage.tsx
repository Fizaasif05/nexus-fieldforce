import { PageHeader, EmptyState } from '../../components/ui';

export function AgentLeavesPage() {
  return (
    <div>
      <PageHeader title="Leaves" subtitle="Apply for leave and track approvals." />
      <EmptyState
        title="No leave data loaded"
        detail="Leave requests will be connected to the leaves API."
      />
    </div>
  );
}
