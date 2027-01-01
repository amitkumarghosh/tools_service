import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { User } from '../../api/auth';
import { allocateCall, type CallWithLatest } from '../../api/calls';
import { ApiError } from '../../api/http';

export function ReallocatePanel({
  calls,
  technicians,
}: {
  calls: CallWithLatest[];
  technicians: User[];
}) {
  const queryClient = useQueryClient();
  const [selectedCallId, setSelectedCallId] = useState(calls[0]?.unique_id ?? '');
  const [selectedTech, setSelectedTech] = useState(technicians[0]?.username ?? '');
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(
    null
  );

  useEffect(() => {
    if (calls.length > 0 && !calls.some((c) => c.unique_id === selectedCallId)) {
      setSelectedCallId(calls[0].unique_id);
    }
  }, [calls, selectedCallId]);

  useEffect(() => {
    if (technicians.length > 0 && !selectedTech) {
      setSelectedTech(technicians[0].username);
    }
  }, [technicians, selectedTech]);

  const mutation = useMutation({
    mutationFn: () => allocateCall(selectedCallId, selectedTech),
    onSuccess: () => {
      setFeedback({
        type: 'success',
        text: `Call ${selectedCallId} allocated to ${selectedTech}.`,
      });
      queryClient.invalidateQueries({ queryKey: ['calls'] });
    },
    onError: (err) => {
      setFeedback({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Reallocation failed.',
      });
    },
  });

  if (calls.length === 0 || technicians.length === 0) return null;

  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ fontWeight: 700 }}>Reallocate a Call</div>
      {feedback && (
        <div className={`alert ${feedback.type === 'error' ? 'alert-error' : 'alert-success'}`}>
          {feedback.text}
        </div>
      )}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'flex-end' }}>
        <div className="field" style={{ flex: '1 1 220px' }}>
          <label>Call ID</label>
          <select
            className="select"
            value={selectedCallId}
            onChange={(e) => setSelectedCallId(e.target.value)}
          >
            {calls.map((c) => (
              <option key={c.unique_id} value={c.unique_id}>
                {c.unique_id} — {c.shop_name}
              </option>
            ))}
          </select>
        </div>

        <div className="field" style={{ flex: '1 1 220px' }}>
          <label>Technician</label>
          <select
            className="select"
            value={selectedTech}
            onChange={(e) => setSelectedTech(e.target.value)}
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
          disabled={mutation.isPending}
          onClick={() => mutation.mutate()}
        >
          {mutation.isPending ? 'Reallocating...' : 'Reallocate'}
        </button>
      </div>
    </div>
  );
}
