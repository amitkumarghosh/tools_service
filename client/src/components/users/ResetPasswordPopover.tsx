import { useState, type FormEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import { ApiError } from '../../api/http';
import { adminResetUserPassword } from '../../api/users';

export function ResetPasswordPopover({
  username,
  onDone,
}: {
  username: string;
  onDone: () => void;
}) {
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: () => adminResetUserPassword(username, password),
    onSuccess: (res) => {
      setErrorMsg(null);
      setSuccessMsg(res.message);
      setPassword('');
    },
    onError: (err) => {
      setSuccessMsg(null);
      setErrorMsg(err instanceof ApiError ? err.message : 'Reset failed.');
    },
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    mutation.mutate();
  };

  return (
    <form
      onSubmit={handleSubmit}
      style={{
        marginTop: 10,
        padding: 12,
        borderRadius: 10,
        background: 'var(--input)',
        border: '1px solid var(--border)',
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
      }}
    >
      {errorMsg && <div className="alert alert-error">{errorMsg}</div>}
      {successMsg && <div className="alert alert-success">{successMsg}</div>}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
        <input
          type="password"
          className="input"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="New password (min 8 chars)"
          style={{ flex: '1 1 200px' }}
        />
        <button type="submit" className="btn btn-sm btn-primary" disabled={mutation.isPending}>
          {mutation.isPending ? 'Saving...' : 'Save Password'}
        </button>
        <button type="button" className="btn btn-sm" onClick={onDone}>
          Close
        </button>
      </div>
    </form>
  );
}
