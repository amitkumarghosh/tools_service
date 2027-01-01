import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { fetchCalls } from '../api/calls';
import { JobList } from '../components/calls/JobList';
import { PageHeader } from '../components/layout/PageHeader';

export function MyPendingJobsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const q = searchParams.get('q') ?? '';

  const { data, isLoading, error } = useQuery({
    queryKey: ['calls', { scope: 'mine', status: 'UNASSIGNED,PENDING', q }],
    queryFn: () =>
      fetchCalls({
        scope: 'mine',
        status: 'UNASSIGNED,PENDING',
        q,
      }),
  });

  const calls = data?.calls ?? [];

  return (
    <>
      <PageHeader
        title="My Pending Jobs"
        subtitle="Jobs allocated to you that are not yet closed."
      />

      <div className="card">
        <div className="field">
          <label htmlFor="my-pending-search">Search by shop name, mobile, or Unique ID</label>
          <input
            id="my-pending-search"
            type="text"
            className="input"
            value={q}
            onChange={(e) => {
              const val = e.target.value;
              setSearchParams(val ? { q: val } : {}, { replace: true });
            }}
            placeholder="Search..."
          />
        </div>
      </div>

      {isLoading ? (
        <div className="muted">Loading pending jobs...</div>
      ) : error ? (
        <div className="alert alert-error">Failed to load pending jobs.</div>
      ) : (
        <>
          <div style={{ fontWeight: 600 }}>{calls.length} pending job(s)</div>
          <JobList
            calls={calls}
            emptyMessage="No pending jobs right now. 🎉"
          />
        </>
      )}
    </>
  );
}
