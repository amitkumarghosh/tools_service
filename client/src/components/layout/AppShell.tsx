import { useState } from 'react';
import { Menu } from 'lucide-react';
import { Outlet } from 'react-router-dom';
import { ThemeToggle } from '../ui/ThemeToggle';
import { Sidebar } from './Sidebar';

export function AppShell() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="app-shell">
      <div className="mobile-topbar">
        <button
          type="button"
          className="btn btn-sm"
          onClick={() => setSidebarOpen(true)}
          aria-label="Open menu"
        >
          <Menu size={18} />
          <span>Menu</span>
        </button>
        <div style={{ fontWeight: 700 }}>🛠️ Tools&amp;Tools</div>
        <ThemeToggle />
      </div>

      <div
        className={`sidebar-backdrop ${sidebarOpen ? 'open' : ''}`}
        onClick={() => setSidebarOpen(false)}
      />

      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <main className="main-area">
        <div className="content-container">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
