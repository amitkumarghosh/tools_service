import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { fetchCalls } from '../api/calls';
import { JobList } from '../components/calls/JobList';
import { PageHeader } from '../components/layout/PageHeader';

export function AdminPendingJobsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedTech = searchParams.get('tech') ?? 'All';

  const { data, isLoading, error } = useQuery({
    queryKey: ['calls', { scope: 'all', status: 'PENDING' }],
    queryFn: () => fetchCalls({ scope: 'all', status: 'PENDING' }),
  });

  const allPending = data?.calls ?? [];

  const usernamesPresent = useMemo(() => {
    const set = new Set<string>();
    for (const c of allPending) {
      if (c.allocated_to_username) set.add(c.allocated_to_username);
    }
    return Array.from(set).sort();
  }, [allPending]);

  const filtered = useMemo(() => {
    if (selectedTech === 'All') return allPending;
    return allPending.filter((c) => c.allocated_to_username === selectedTech);
  }, [allPending, selectedTech]);

  return (
    <>
      <PageHeader
        title="Pending Jobs"
        subtitle="All allocated jobs that are not yet closed, across every technician."
      />

      <div className="card">
        <div className="field" style={{ maxWidth: 320 }}>
          <label htmlFor="filter-tech">Filter by technician</label>
          <select
            id="filter-tech"
            className="select"
            value={selectedTech}
            onChange={(e) => {
              const val = e.target.value;
              setSearchParams(val === 'All' ? {} : { tech: val }, { replace: true });
            }}
          >
            <option value="All">All</option>
            {usernamesPresent.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>
        </div>
      </div>

      {isLoading ? (
        <div className="muted">Loading pending jobs...</div>
      ) : error ? (
        <div className="alert alert-error">Failed to load pending jobs.</div>
      ) : (
        <JobList
          calls={filtered}
          showTechnician
          emptyMessage="No pending jobs found."
        />
      )}
    </>
  );
}
