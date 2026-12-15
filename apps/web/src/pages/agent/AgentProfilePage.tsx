import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { UserCheck, Shield, MapPin, ShieldCheck } from 'lucide-react';
import { fetchMe, type SessionUser } from '../../lib/api/endpoints';
import { useLocation, useNavigate, Navigate } from 'react-router-dom';
import { EmptyState, PageHeader, StatCard } from '../../components/ui';

export function AgentProfilePage() {
  const {
    data: user,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery<SessionUser, Error>({
    queryKey: ['agent-profile'],
    queryFn: fetchMe,
  });

  if (isLoading) {
    return <div className="min-h-screen flex items-center justify-center">Loading profile...</div>;
  }
  if (isError) {
    return (
      <div className="glass rounded-card p-4 text-sm text-red-300">
        <p>{error?.message ?? 'Failed to load profile'}</p>
        <button
          onClick={() => void refetch()}
          className="mt-2 px-4 py-2 rounded-button border border-primary/40 text-primary"
        >
          Retry
        </button>
      </div>
    );
  }
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="min-h-screen bg-background">
      <PageHeader title="My profile" subtitle="Your account details and role information." />

      <div className="glass rounded-card p-5 shadow-card mb-5">
        <div className="grid grid-cols-2 gap-4 mb-4">
          <StatCard label="Name" value={user.name ?? '—'} icon={<UserCheck size={16} />} />
          <StatCard label="Email" value={user.email ?? '—'} icon={<ShieldCheck size={16} />} />
          <StatCard label="Phone" value={user.phone ?? '—'} icon={<MapPin size={16} />} />
          <StatCard label="Role" value={user.role ?? '—'} icon={<Shield size={16} />} />
          <StatCard
            label="Distributor"
            value={user.distributorId ?? '—'}
            icon={<MapPin size={16} />}
          />
        </div>
      </div>
    </div>
  );
}
