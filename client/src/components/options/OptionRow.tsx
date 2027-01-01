import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ApiError } from '../../api/http';
import { deleteOption, updateOption, type DropdownOption } from '../../api/options';

export function OptionRow({ option }: { option: DropdownOption }) {
  const queryClient = useQueryClient();
  const [name, setName] = useState(option.name);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const isDirty = name.trim() !== option.name;

  const patchMutation = useMutation({
    mutationFn: (updates: { name?: string; active?: boolean; is_closing?: boolean }) =>
      updateOption(option.id, updates),
    onSuccess: (res) => {
      setErrorMsg(null);
      setName(res.option.name);
      queryClient.invalidateQueries({ queryKey: ['options', option.category] });
    },
    onError: (err) => {
      setErrorMsg(err instanceof ApiError ? err.message : 'Update failed.');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => deleteOption(option.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['options', option.category] });
    },
    onError: (err) => {
      setErrorMsg(err instanceof ApiError ? err.message : 'Delete failed.');
    },
  });

  return (
    <div
      style={{
        padding: '10px 12px',
        borderRadius: 10,
        background: 'var(--input)',
        border: '1px solid var(--border)',
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
      }}
    >
      {errorMsg && <div className="alert alert-error">{errorMsg}</div>}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
        <input
          type="text"
          className="input"
          value={name}
          onChange={(e) => setName(e.target.value)}
          style={{ flex: '1 1 220px' }}
        />

        {option.category === 'call_status' && (
          <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', fontSize: '0.86rem' }}>
            <input
              type="checkbox"
              checked={option.is_closing}
              onChange={(e) =>
                patchMutation.mutate({ is_closing: e.target.checked })
              }
            />
            <span>Counts as Closed</span>
          </label>
        )}

        <div style={{ display: 'flex', gap: 8 }}>
          {isDirty && (
            <button
              type="button"
              className="btn btn-sm btn-primary"
              disabled={patchMutation.isPending}
              onClick={() => patchMutation.mutate({ name })}
            >
              Save
            </button>
          )}

          <button
            type="button"
            className="btn btn-sm"
            disabled={patchMutation.isPending}
            onClick={() => patchMutation.mutate({ active: !option.active })}
          >
            {option.active ? 'Hide' : 'Show'}
          </button>

          <button
            type="button"
            className="btn btn-sm btn-danger"
            disabled={deleteMutation.isPending}
            onClick={() => deleteMutation.mutate()}
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}
