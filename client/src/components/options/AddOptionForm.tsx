import { useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ApiError } from '../../api/http';
import { createOption, type OptionCategory } from '../../api/options';

export function AddOptionForm({ category }: { category: OptionCategory }) {
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: () => createOption(category, name),
    onSuccess: () => {
      setErrorMsg(null);
      setName('');
      queryClient.invalidateQueries({ queryKey: ['options', category] });
    },
    onError: (err) => {
      setErrorMsg(err instanceof ApiError ? err.message : 'Failed to add option.');
    },
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!name.trim()) {
      setErrorMsg('Option name cannot be empty.');
      return;
    }
    mutation.mutate();
  };

  return (
    <form className="card" onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {errorMsg && <div className="alert alert-error">{errorMsg}</div>}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'flex-end' }}>
        <div className="field" style={{ flex: '1 1 240px' }}>
          <label htmlFor="new-option-name">Add new option</label>
          <input
            id="new-option-name"
            type="text"
            className="input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Option name"
          />
        </div>
        <button type="submit" className="btn btn-primary" disabled={mutation.isPending}>
          {mutation.isPending ? 'Adding...' : 'Add Option'}
        </button>
      </div>
    </form>
  );
}
