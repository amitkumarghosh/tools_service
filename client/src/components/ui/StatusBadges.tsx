import type { JobStatus } from '../../api/calls';

export function StatusBadges({
  jobStatus,
  visitStatus,
}: {
  jobStatus: JobStatus;
  visitStatus?: string | null;
}) {
  const jobClass =
    jobStatus === 'CLOSED'
      ? 'badge-closed'
      : jobStatus === 'PENDING'
        ? 'badge-pending'
        : 'badge-unassigned';

  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
      <span className={`badge ${jobClass}`}>{jobStatus}</span>
      {visitStatus ? <span className="badge badge-visit">{visitStatus}</span> : null}
    </div>
  );
}
