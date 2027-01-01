import { Navigate, Route, Routes } from 'react-router-dom';
import type { UserRole } from './api/auth';
import { AppShell } from './components/layout/AppShell';
import { useAuth } from './context/AuthContext';
import { AdminPendingJobsPage } from './pages/AdminPendingJobsPage';
import { AllocateJobsPage } from './pages/AllocateJobsPage';
import { ChangePasswordPage } from './pages/ChangePasswordPage';
import { DashboardPage } from './pages/DashboardPage';
import { DocumentsPage } from './pages/DocumentsPage';
import { LoginPage } from './pages/LoginPage';
import { ManageOptionsPage } from './pages/ManageOptionsPage';
import { ManageUsersPage } from './pages/ManageUsersPage';
import { MyClosedJobsPage } from './pages/MyClosedJobsPage';
import { MyPendingJobsPage } from './pages/MyPendingJobsPage';
import { RegisterCallPage } from './pages/RegisterCallPage';

function homeForRole(role: UserRole): string {
  return role === 'Admin' ? '/calls/new' : '/my/pending';
}

function ProtectedRoute({
  roles,
  children,
}: {
  roles?: UserRole[];
  children: React.ReactNode;
}) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div style={{ padding: 32, textAlign: 'center' }} className="muted">
        Loading...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (roles && !roles.includes(user.role)) {
    return <Navigate to={homeForRole(user.role)} replace />;
  }

  return <>{children}</>;
}

function HomeRedirect() {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div style={{ padding: 32, textAlign: 'center' }} className="muted">
        Loading...
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={homeForRole(user.role)} replace />;
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/" element={<HomeRedirect />} />

      <Route
        element={
          <ProtectedRoute>
            <AppShell />
          </ProtectedRoute>
        }
      >
        <Route path="/calls/new" element={<RegisterCallPage />} />
        <Route path="/documents" element={<DocumentsPage />} />
        <Route path="/password" element={<ChangePasswordPage />} />

        <Route
          path="/allocate"
          element={
            <ProtectedRoute roles={['Admin']}>
              <AllocateJobsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/pending"
          element={
            <ProtectedRoute roles={['Admin']}>
              <AdminPendingJobsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute roles={['Admin']}>
              <DashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/options"
          element={
            <ProtectedRoute roles={['Admin']}>
              <ManageOptionsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/users"
          element={
            <ProtectedRoute roles={['Admin']}>
              <ManageUsersPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/my/pending"
          element={
            <ProtectedRoute roles={['Service_user']}>
              <MyPendingJobsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/my/closed"
          element={
            <ProtectedRoute roles={['Service_user']}>
              <MyClosedJobsPage />
            </ProtectedRoute>
          }
        />
      </Route>

      <Route path="*" element={<HomeRedirect />} />
    </Routes>
  );
}
