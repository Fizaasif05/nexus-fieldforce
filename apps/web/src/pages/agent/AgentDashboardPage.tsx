import { PageHeader, EmptyState } from '../../components/ui';

export function AgentDashboardPage() {
  return (
    <div>
      <PageHeader title="My dashboard" subtitle="Your visits, orders, reports and activity." />
      <EmptyState
        title="Dashboard data loading soon"
        detail="This panel uses only your own API-scoped records."
      />
    </div>
  );
}
