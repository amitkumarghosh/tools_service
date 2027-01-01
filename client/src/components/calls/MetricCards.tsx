import type { CallStats } from '../../api/calls';

export function MetricCards({ stats }: { stats?: CallStats }) {
  const items = [
    { label: 'Total Calls', value: stats?.total ?? 0 },
    { label: 'Unassigned', value: stats?.unassigned ?? 0 },
    { label: 'Pending', value: stats?.pending ?? 0 },
    { label: 'Closed', value: stats?.closed ?? 0 },
  ];

  return (
    <div className="grid-4">
      {items.map((item) => (
        <div key={item.label} className="card" style={{ padding: '16px 18px' }}>
          <div className="muted" style={{ fontSize: '0.84rem', fontWeight: 600 }}>
            {item.label}
          </div>
          <div style={{ fontSize: '1.65rem', fontWeight: 700, marginTop: 4 }}>
            {item.value}
          </div>
        </div>
      ))}
    </div>
  );
}
