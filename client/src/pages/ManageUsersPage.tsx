import { useQuery } from '@tanstack/react-query';
import { fetchUsers } from '../api/users';
import { PageHeader } from '../components/layout/PageHeader';
import { CreateUserForm } from '../components/users/CreateUserForm';
import { UserRow } from '../components/users/UserRow';

export function ManageUsersPage() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['users'],
    queryFn: fetchUsers,
  });

  const users = data?.users ?? [];

  return (
    <>
      <PageHeader
        title="Manage Users"
        subtitle="Create accounts, reset passwords, and control access."
      />

      <CreateUserForm />

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ fontWeight: 700 }}>Users ({users.length})</div>
        {isLoading ? (
          <div className="muted">Loading users...</div>
        ) : error ? (
          <div className="alert alert-error">Failed to load users.</div>
        ) : (
          users.map((u) => <UserRow key={u.username} user={u} />)
        )}
      </div>
    </>
  );
}
