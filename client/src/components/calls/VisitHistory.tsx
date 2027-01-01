import { useQuery } from '@tanstack/react-query';
import { fetchCallHistory } from '../../api/calls';

export function VisitHistory({ uniqueId }: { uniqueId: string }) {
  const { data, isLoading, error } = useQuery({
    queryKey: ['history', uniqueId],
    queryFn: () => fetchCallHistory(uniqueId),
  });

  if (isLoading) return <div className="muted">Loading history...</div>;
  if (error) return <div className="alert alert-error">Failed to load history.</div>;

  const history = data?.history ?? [];
  if (history.length === 0) {
    return <div className="muted">No previous updates yet.</div>;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>History (newest first)</div>
      {history.map((item) => (
        <div
          key={item.id}
          style={{
            padding: '10px 12px',
            borderRadius: 10,
            background: 'var(--input)',
            border: '1px solid var(--border)',
            fontSize: '0.85rem',
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'space-between' }}>
            <strong>{item.timestamp}</strong>
            <div style={{ display: 'flex', gap: 6 }}>
              {item.visit_status && <span className="badge badge-visit">{item.visit_status}</span>}
              {item.call_status && <span className="badge badge-pending">{item.call_status}</span>}
            </div>
          </div>
          {item.reason_pending && (
            <div style={{ marginTop: 4 }}>
              <span className="muted">Pending reason:</span> {item.reason_pending}
            </div>
          )}
          {item.remarks && (
            <div style={{ marginTop: 4 }}>
              <span className="muted">Remarks:</span> {item.remarks}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
