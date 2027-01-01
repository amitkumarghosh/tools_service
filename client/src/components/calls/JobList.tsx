import type { CallWithLatest } from '../../api/calls';
import { JobRow } from './JobRow';

export function JobList({
  calls,
  showTechnician = false,
  emptyMessage,
}: {
  calls: CallWithLatest[];
  showTechnician?: boolean;
  emptyMessage: string;
}) {
  if (calls.length === 0) {
    return <div className="alert alert-info">{emptyMessage}</div>;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {calls.map((call) => (
        <JobRow key={call.unique_id} call={call} showTechnician={showTechnician} />
      ))}
    </div>
  );
}
