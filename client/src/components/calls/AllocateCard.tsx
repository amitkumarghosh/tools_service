import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { User } from '../../api/auth';
import { allocateCall, type CallWithLatest } from '../../api/calls';
import { ApiError } from '../../api/http';

export function AllocateCard({
  call,
  technicians,
}: {
  call: CallWithLatest;
  technicians: User[];
}) {
  const queryClient = useQueryClient();
  const [selectedTech, setSelectedTech] = useState(technicians[0]?.username ?? '');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: () => allocateCall(call.unique_id, selectedTech),
    onSuccess: () => {
      setErrorMsg(null);
      queryClient.invalidateQueries({ queryKey: ['calls'] });
    },
    onError: (err) => {
      setErrorMsg(err instanceof ApiError ? err.message : 'Allocation failed.');
    },
  });

  return (
    <div className="card">
      <div className="job-row-header">
        <div>
          <div style={{ fontWeight: 700, fontSize: '1.02rem' }}>{call.shop_name}</div>
          <div className="muted" style={{ fontSize: '0.84rem' }}>
            {call.unique_id}
          </div>
        </div>
        <span className="badge badge-unassigned">UNASSIGNED</span>
      </div>

      <div className="job-meta-grid">
        <div>
          <span className="muted">Mobile:</span> {call.customer_mobile}
        </div>
        <div>
          <span className="muted">Machine:</span> {call.machine || '-'}
        </div>
        <div>
          <span className="muted">Address:</span> {call.customer_address || '-'}
        </div>
        <div>
          <span className="muted">Warranty:</span> {call.warranty_status || '-'}
        </div>
        <div>
          <span className="muted">Received by:</span> {call.call_received_by || '-'}
        </div>
        <div>
          <span className="muted">Registered:</span> {call.timestamp}
        </div>
      </div>

      {errorMsg && (
        <div className="alert alert-error" style={{ marginTop: 10 }}>
          {errorMsg}
        </div>
      )}

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 10,
          alignItems: 'flex-end',
          marginTop: 14,
        }}
      >
        <div className="field" style={{ flex: '1 1 240px' }}>
          <label>Assign to</label>
          <select
            className="select"
            value={selectedTech}
            onChange={(e) => setSelectedTech(e.target.value)}
            disabled={technicians.length === 0}
          >
            {technicians.map((t) => (
              <option key={t.username} value={t.username}>
                {t.full_name} ({t.username})
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          disabled={!selectedTech || mutation.isPending}
          onClick={() => mutation.mutate()}
        >
          {mutation.isPending ? 'Allocating...' : 'Allocate'}
        </button>
      </div>
    </div>
  );
}
