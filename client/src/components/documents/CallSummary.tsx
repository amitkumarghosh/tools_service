import type { CallRecord } from '../../api/calls';

export function CallSummary({
  call,
  documentCount,
}: {
  call: CallRecord;
  documentCount: number;
}) {
  return (
    <div className="card" style={{ display: 'flex', flexWrap: 'wrap', gap: 18, alignItems: 'center', justifyContent: 'space-between' }}>
      <div>
        <div style={{ fontWeight: 700, fontSize: '1.05rem' }}>{call.shop_name}</div>
        <div className="muted" style={{ fontSize: '0.86rem' }}>
          {call.unique_id} • Mobile: {call.customer_mobile}
        </div>
      </div>
      <div className="badge badge-pending">
        {documentCount} document(s)
      </div>
    </div>
  );
}
