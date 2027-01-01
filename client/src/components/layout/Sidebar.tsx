import {
  BarChart3,
  ClipboardList,
  Clock,
  FileText,
  KeyRound,
  LogOut,
  PlusCircle,
  SlidersHorizontal,
  UserCheck,
  Users,
  CheckCircle2,
} from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { ThemeToggle } from '../ui/ThemeToggle';

interface NavEntry {
  to: string;
  label: string;
  icon: React.ReactNode;
}

export function Sidebar({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { user, logout } = useAuth();
  if (!user) return null;

  const adminMenu: NavEntry[] = [
    { to: '/calls/new', label: 'Register New Call', icon: <PlusCircle size={17} /> },
    { to: '/allocate', label: 'Allocate Jobs', icon: <UserCheck size={17} /> },
    { to: '/pending', label: 'Pending Jobs', icon: <Clock size={17} /> },
    { to: '/dashboard', label: 'All Calls Dashboard', icon: <BarChart3 size={17} /> },
    { to: '/documents', label: 'Documents', icon: <FileText size={17} /> },
    { to: '/options', label: 'Manage Dropdown Options', icon: <SlidersHorizontal size={17} /> },
    { to: '/users', label: 'Manage Users', icon: <Users size={17} /> },
    { to: '/password', label: 'Change Password', icon: <KeyRound size={17} /> },
  ];

  const techMenu: NavEntry[] = [
    { to: '/my/pending', label: 'My Pending Jobs', icon: <ClipboardList size={17} /> },
    { to: '/calls/new', label: 'Register New Call', icon: <PlusCircle size={17} /> },
    { to: '/my/closed', label: 'My Closed Jobs', icon: <CheckCircle2 size={17} /> },
    { to: '/documents', label: 'Documents', icon: <FileText size={17} /> },
    { to: '/password', label: 'Change Password', icon: <KeyRound size={17} /> },
  ];

  const items = user.role === 'Admin' ? adminMenu : techMenu;

  return (
    <aside className={`sidebar ${open ? 'open' : ''}`}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <div style={{ fontWeight: 700, fontSize: '1rem' }}>🛠️ Tools&amp;Tools</div>
        <ThemeToggle />
      </div>

      <div
        style={{
          padding: '10px 12px',
          borderRadius: 10,
          background: 'var(--card)',
          border: '1px solid var(--border)',
        }}
      >
        <div style={{ fontWeight: 600 }}>{user.full_name}</div>
        <div className="muted" style={{ fontSize: '0.82rem' }}>
          Role: {user.role}
        </div>
      </div>

      <nav className="nav-list">
        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={onClose}
            className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
          >
            {item.icon}
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <button
        type="button"
        className="btn"
        onClick={() => logout()}
        style={{ width: '100%' }}
      >
        <LogOut size={16} />
        <span>Log out</span>
      </button>
    </aside>
  );
}
