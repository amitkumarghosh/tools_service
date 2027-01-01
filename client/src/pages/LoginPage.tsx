import { useState, type FormEvent } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Navigate, useNavigate } from 'react-router-dom';
import { resetPasswordPublic } from '../api/auth';
import { ApiError } from '../api/http';
import { ThemeToggle } from '../components/ui/ThemeToggle';
import { useAuth } from '../context/AuthContext';

export function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [resetOpen, setResetOpen] = useState(false);
  const [resetUsername, setResetUsername] = useState('');
  const [resetCurrent, setResetCurrent] = useState('');
  const [resetNew, setResetNew] = useState('');
  const [resetConfirm, setResetConfirm] = useState('');
  const [resetError, setResetError] = useState<string | null>(null);
  const [resetSuccess, setResetSuccess] = useState<string | null>(null);
  const [resetLoading, setResetLoading] = useState(false);

  if (user) {
    return <Navigate to={user.role === 'Admin' ? '/calls/new' : '/my/pending'} replace />;
  }

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setSubmitting(true);
    try {
      const loggedIn = await login(username, password);
      navigate(loggedIn.role === 'Admin' ? '/calls/new' : '/my/pending', {
        replace: true,
      });
    } catch (err) {
      setLoginError(
        err instanceof ApiError
          ? err.message
          : 'Invalid username or password, or account is inactive.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = async (e: FormEvent) => {
    e.preventDefault();
    setResetError(null);
    setResetSuccess(null);

    if (!resetUsername.trim() || !resetCurrent || !resetNew || !resetConfirm) {
      setResetError('Please fill in all password reset fields.');
      return;
    }
    if (resetNew !== resetConfirm) {
      setResetError('New password and confirmation do not match.');
      return;
    }

    setResetLoading(true);
    try {
      const res = await resetPasswordPublic({
        username: resetUsername,
        current_password: resetCurrent,
        new_password: resetNew,
        confirm_password: resetConfirm,
      });
      setResetSuccess(res.message);
      setResetCurrent('');
      setResetNew('');
      setResetConfirm('');
    } catch (err) {
      setResetError(
        err instanceof ApiError
          ? err.message
          : 'Username or current password is incorrect.'
      );
    } finally {
      setResetLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        padding: 20,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <ThemeToggle />
      </div>

      <div
        style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <div style={{ width: '100%', maxWidth: 440, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 32 }}>🛠️</div>
              <h1 style={{ margin: '6px 0 4px', fontSize: '1.35rem' }}>
                Tools&amp;Tools Service Call Manager
              </h1>
              <p className="muted" style={{ margin: 0 }}>
                Log in to your Service Dashboard
              </p>
            </div>

            {loginError && <div className="alert alert-error">{loginError}</div>}

            <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="field">
                <label htmlFor="login-username">Username</label>
                <input
                  id="login-username"
                  type="text"
                  className="input"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="e.g. rabi.tech"
                  autoComplete="username"
                />
              </div>

              <div className="field">
                <label htmlFor="login-password">Password</label>
                <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    className="input"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                    style={{ paddingRight: 42 }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    style={{
                      position: 'absolute',
                      right: 8,
                      background: 'transparent',
                      border: 'none',
                      cursor: 'pointer',
                      color: 'var(--muted)',
                      display: 'flex',
                      alignItems: 'center',
                    }}
                  >
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </div>

              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting ? 'Signing in...' : 'Sign In'}
              </button>
            </form>

            <hr className="divider" style={{ margin: '4px 0' }} />

            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setResetOpen((prev) => !prev)}
            >
              {resetOpen ? 'Hide Reset password' : 'Reset password'}
            </button>

            {resetOpen && (
              <form onSubmit={handleReset} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {resetError && <div className="alert alert-error">{resetError}</div>}
                {resetSuccess && <div className="alert alert-success">{resetSuccess}</div>}

                <div className="field">
                  <label>Username</label>
                  <input
                    type="text"
                    className="input"
                    value={resetUsername}
                    onChange={(e) => setResetUsername(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label>Current password</label>
                  <input
                    type="password"
                    className="input"
                    value={resetCurrent}
                    onChange={(e) => setResetCurrent(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label>New password</label>
                  <input
                    type="password"
                    className="input"
                    value={resetNew}
                    onChange={(e) => setResetNew(e.target.value)}
                    placeholder="Min 8 characters"
                  />
                </div>
                <div className="field">
                  <label>Re-type new password</label>
                  <input
                    type="password"
                    className="input"
                    value={resetConfirm}
                    onChange={(e) => setResetConfirm(e.target.value)}
                  />
                </div>
                <button type="submit" className="btn btn-primary" disabled={resetLoading}>
                  {resetLoading ? 'Updating...' : 'Update Password'}
                </button>
              </form>
            )}
          </div>

          <p className="muted" style={{ textAlign: 'center', fontSize: '0.82rem', margin: 0 }}>
            Access restricted — authorized personnel only. New technician accounts are created by an Admin.
          </p>
        </div>
      </div>
    </div>
  );
}
