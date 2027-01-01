import { useQuery } from '@tanstack/react-query';
import { fetchCalls, type CallWithLatest } from '../api/calls';
import { PageHeader } from '../components/layout/PageHeader';
import { DataTable, type ColumnDef } from '../components/ui/DataTable';

const columns: ColumnDef<CallWithLatest>[] = [
  { key: 'unique_id', header: 'Unique ID', render: (r) => r.unique_id },
  { key: 'shop_name', header: 'Shop Name', render: (r) => r.shop_name },
  { key: 'customer_mobile', header: 'Customer Mobile', render: (r) => r.customer_mobile },
  { key: 'machine', header: 'Machine', render: (r) => r.machine || '-' },
  {
    key: 'visit_status',
    header: 'Visit Status',
    render: (r) => r.latest_visit_status || '-',
  },
  {
    key: 'last_updated',
    header: 'Last Updated',
    render: (r) => r.latest_update_timestamp || r.timestamp,
  },
];

export function MyClosedJobsPage() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['calls', { scope: 'mine', status: 'CLOSED' }],
    queryFn: () => fetchCalls({ scope: 'mine', status: 'CLOSED' }),
  });

  const calls = data?.calls ?? [];

  return (
    <>
      <PageHeader
        title="My Closed Jobs"
        subtitle="Full history of jobs you've closed."
      />

      {isLoading ? (
        <div className="muted">Loading closed jobs...</div>
      ) : error ? (
        <div className="alert alert-error">Failed to load closed jobs.</div>
      ) : (
        <DataTable
          columns={columns}
          rows={calls}
          rowKey={(r) => r.unique_id}
          emptyMessage="No closed jobs yet."
        />
      )}
    </>
  );
}
