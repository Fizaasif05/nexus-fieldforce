import { PageHeader, EmptyState } from '../../components/ui';

export function AgentProfilePage() {
  return (
    <div>
      <PageHeader title="My profile" subtitle="Your signed-in account details." />
      <EmptyState
        title="Profile details loading soon"
        detail="This page reads only your authenticated session."
      />
    </div>
  );
}
