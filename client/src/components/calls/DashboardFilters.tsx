import type { User } from '../../api/auth';
import type { JobStatus } from '../../api/calls';

const ALL_STATUSES: JobStatus[] = ['UNASSIGNED', 'PENDING', 'CLOSED'];

export function DashboardFilters({
  statuses,
  onStatusesChange,
  technician,
  onTechnicianChange,
  q,
  onQChange,
  technicians,
}: {
  statuses: JobStatus[];
  onStatusesChange: (next: JobStatus[]) => void;
  technician: string;
  onTechnicianChange: (next: string) => void;
  q: string;
  onQChange: (next: string) => void;
  technicians: User[];
}) {
  const toggleStatus = (st: JobStatus) => {
    if (statuses.includes(st)) {
      onStatusesChange(statuses.filter((s) => s !== st));
    } else {
      onStatusesChange([...statuses, st]);
    }
  };

  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div className="grid-3">
        <div className="field">
          <label>Status</label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, paddingTop: 4 }}>
            {ALL_STATUSES.map((st) => {
              const active = statuses.includes(st);
              return (
                <button
                  key={st}
                  type="button"
                  className={`btn btn-sm ${active ? 'btn-primary' : ''}`}
                  onClick={() => toggleStatus(st)}
                >
                  {st}
                </button>
              );
            })}
          </div>
        </div>

        <div className="field">
          <label>Technician</label>
          <select
            className="select"
            value={technician}
            onChange={(e) => onTechnicianChange(e.target.value)}
          >
            <option value="All">All</option>
            {technicians.map((t) => (
              <option key={t.username} value={t.username}>
                {t.full_name} ({t.username})
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label>Search (shop, mobile, ID)</label>
          <input
            type="text"
            className="input"
            value={q}
            onChange={(e) => onQChange(e.target.value)}
            placeholder="Search..."
          />
        </div>
      </div>
    </div>
  );
}
