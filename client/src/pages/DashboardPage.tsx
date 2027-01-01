import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import {
  fetchCalls,
  fetchCallStats,
  type CallWithLatest,
  type JobStatus,
} from '../api/calls';
import { fetchTechnicians } from '../api/users';
import { DashboardFilters } from '../components/calls/DashboardFilters';
import { MetricCards } from '../components/calls/MetricCards';
import { ReallocatePanel } from '../components/calls/ReallocatePanel';
import { PageHeader } from '../components/layout/PageHeader';
import { DataTable, type ColumnDef } from '../components/ui/DataTable';
import { StatusBadges } from '../components/ui/StatusBadges';

const VALID_STATUSES = new Set<JobStatus>(['UNASSIGNED', 'PENDING', 'CLOSED']);

const columns: ColumnDef<CallWithLatest>[] = [
  { key: 'unique_id', header: 'Unique ID', render: (r) => r.unique_id },
  { key: 'timestamp', header: 'Registered', render: (r) => r.timestamp },
  { key: 'shop_name', header: 'Shop Name', render: (r) => r.shop_name },
  { key: 'customer_mobile', header: 'Mobile', render: (r) => r.customer_mobile },
  { key: 'machine', header: 'Machine', render: (r) => r.machine || '-' },
  { key: 'warranty_status', header: 'Warranty', render: (r) => r.warranty_status || '-' },
  {
    key: 'allocated_to_username',
    header: 'Technician',
    render: (r) => r.allocated_to_username || '-',
  },
  {
    key: 'job_status',
    header: 'Overall Status',
    render: (r) => <StatusBadges jobStatus={r.job_status} />,
  },
  {
    key: 'latest_visit_status',
    header: 'Latest Visit',
    render: (r) => r.latest_visit_status || '-',
  },
  {
    key: 'latest_call_status',
    header: 'Latest Call Status',
    render: (r) => r.latest_call_status || '-',
  },
  {
    key: 'latest_update_timestamp',
    header: 'Last Updated',
    render: (r) => r.latest_update_timestamp || '-',
  },
];

export function DashboardPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const statusParam = searchParams.get('status') ?? '';
  const statuses = statusParam
    .split(',')
    .map((s) => s.trim().toUpperCase())
    .filter((s): s is JobStatus => VALID_STATUSES.has(s as JobStatus));

  const technician = searchParams.get('tech') ?? 'All';
  const q = searchParams.get('q') ?? '';

  const updateParams = (next: {
    statuses?: JobStatus[];
    technician?: string;
    q?: string;
  }) => {
    const sp = new URLSearchParams();
    const nextStatuses = next.statuses ?? statuses;
    const nextTech = next.technician ?? technician;
    const nextQ = next.q ?? q;

    if (nextStatuses.length > 0) sp.set('status', nextStatuses.join(','));
    if (nextTech && nextTech !== 'All') sp.set('tech', nextTech);
    if (nextQ) sp.set('q', nextQ);
    setSearchParams(sp, { replace: true });
  };

  const statsQuery = useQuery({
    queryKey: ['calls', 'stats'],
    queryFn: fetchCallStats,
  });

  const techQuery = useQuery({
    queryKey: ['technicians'],
    queryFn: fetchTechnicians,
  });

  const callsQuery = useQuery({
    queryKey: ['calls', { scope: 'all', status: statuses.join(','), technician, q }],
    queryFn: () =>
      fetchCalls({
        scope: 'all',
        status: statuses.join(','),
        technician,
        q,
      }),
  });

  const calls = callsQuery.data?.calls ?? [];
  const technicians = techQuery.data?.technicians ?? [];

  return (
    <>
      <PageHeader
        title="All Calls Dashboard"
        subtitle="Full call history with current visit/status detail."
      />

      <MetricCards stats={statsQuery.data} />

      <DashboardFilters
        statuses={statuses}
        onStatusesChange={(next) => updateParams({ statuses: next })}
        technician={technician}
        onTechnicianChange={(next) => updateParams({ technician: next })}
        q={q}
        onQChange={(next) => updateParams({ q: next })}
        technicians={technicians}
      />

      {callsQuery.isLoading ? (
        <div className="muted">Loading calls...</div>
      ) : callsQuery.error ? (
        <div className="alert alert-error">Failed to load calls.</div>
      ) : (
        <DataTable
          columns={columns}
          rows={calls}
          rowKey={(r) => r.unique_id}
          emptyMessage="No calls match the selected filters."
        />
      )}

      <ReallocatePanel calls={calls} technicians={technicians} />
    </>
  );
}
