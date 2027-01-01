import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { User } from '../../api/auth';
import { setUserActive } from '../../api/users';
import { ResetPasswordPopover } from './ResetPasswordPopover';

export function UserRow({ user }: { user: User }) {
  const queryClient = useQueryClient();
  const [showReset, setShowReset] = useState(false);

  const toggleMutation = useMutation({
    mutationFn: () => setUserActive(user.username, !user.active),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      queryClient.invalidateQueries({ queryKey: ['technicians'] });
    },
  });

  const isSuperAdmin = user.username.toLowerCase() === 'admin';

  return (
    <div className="card">
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 10, alignItems: 'center' }}>
        <div>
          <div style={{ fontWeight: 700 }}>
            {user.full_name}{' '}
            <span className="muted" style={{ fontWeight: 400 }}>
              ({user.username})
            </span>
          </div>
          <div className="muted" style={{ fontSize: '0.84rem', marginTop: 2 }}>
            Role: {user.role} • Email: {user.email || '-'} • Phone: {user.phone || '-'}
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
          <span className={`badge ${user.active ? 'badge-closed' : 'badge-unassigned'}`}>
            {user.active ? 'Active' : 'Inactive'}
          </span>

          {!isSuperAdmin && (
            <button
              type="button"
              className="btn btn-sm"
              disabled={toggleMutation.isPending}
              onClick={() => toggleMutation.mutate()}
            >
              {user.active ? 'Deactivate' : 'Reactivate'}
            </button>
          )}

          <button
            type="button"
            className="btn btn-sm"
            onClick={() => setShowReset((prev) => !prev)}
          >
            Reset password
          </button>
        </div>
      </div>

      {showReset && (
        <ResetPasswordPopover
          username={user.username}
          onDone={() => setShowReset(false)}
        />
      )}
    </div>
  );
}
