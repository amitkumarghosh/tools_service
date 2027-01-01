import { useQuery } from '@tanstack/react-query';
import { fetchCalls } from '../api/calls';
import { fetchTechnicians } from '../api/users';
import { AllocateCard } from '../components/calls/AllocateCard';
import { PageHeader } from '../components/layout/PageHeader';

export function AllocateJobsPage() {
  const callsQuery = useQuery({
    queryKey: ['calls', { scope: 'all', status: 'UNASSIGNED' }],
    queryFn: () => fetchCalls({ scope: 'all', status: 'UNASSIGNED' }),
  });

  const techQuery = useQuery({
    queryKey: ['technicians'],
    queryFn: fetchTechnicians,
  });

  const calls = callsQuery.data?.calls ?? [];
  const technicians = techQuery.data?.technicians ?? [];

  return (
    <>
      <PageHeader
        title="Allocate Jobs"
        subtitle="Assign newly registered calls to a technician."
      />

      {!techQuery.isLoading && technicians.length === 0 && (
        <div className="alert alert-info">
          No Service_user accounts exist yet. Create one under 'Manage Users'.
        </div>
      )}

      {callsQuery.isLoading ? (
        <div className="muted">Loading unallocated calls...</div>
      ) : callsQuery.error ? (
        <div className="alert alert-error">Failed to load calls.</div>
      ) : calls.length === 0 ? (
        <div className="alert alert-info">No unallocated calls. All caught up!</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {calls.map((call) => (
            <AllocateCard
              key={call.unique_id}
              call={call}
              technicians={technicians}
            />
          ))}
        </div>
      )}
    </>
  );
}
