import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useState } from 'react';

export function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [showAdmin, setShowAdmin] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navLinks = [
    { to: '/dashboard', label: 'Dashboard' },
    { to: '/wallet', label: 'Wallet' },
    { to: '/transfer', label: 'Transfer' },
    { to: '/transactions', label: 'History' },
  ];

  const isActive = (path: string) => location.pathname === path;

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <header style={{ background: 'var(--bg-secondary)', borderBottom: '1px solid var(--border)', position: 'sticky', top: 0, zIndex: 100 }}>
        <div style={{ maxWidth: 1100, margin: '0 auto', padding: '0 24px', height: 60, display: 'flex', alignItems: 'center', gap: 32 }}>
          <Link to="/dashboard" style={{ textDecoration: 'none' }}>
            <span className="logo-text" style={{ fontSize: 20 }}>SecureWallet</span>
          </Link>
          <nav style={{ display: 'flex', gap: 4, flex: 1 }}>
            {navLinks.map(l => (
              <Link key={l.to} to={l.to} style={{
                padding: '8px 16px', borderRadius: 'var(--radius-full)', textDecoration: 'none',
                color: isActive(l.to) ? 'var(--accent)' : 'var(--text-secondary)',
                background: isActive(l.to) ? 'var(--accent-dim)' : 'transparent',
                fontSize: 14, fontWeight: 500, transition: 'all 0.2s',
              }}>{l.label}</Link>
            ))}
            {user?.role === 'ADMIN' && (
              <div style={{ position: 'relative' }} onMouseEnter={() => setShowAdmin(true)} onMouseLeave={() => setShowAdmin(false)}>
                <span style={{
                  padding: '8px 16px', borderRadius: 'var(--radius-full)',
                  color: (isActive('/admin/users') || isActive('/admin/audit')) ? 'var(--accent)' : 'var(--text-secondary)',
                  background: (isActive('/admin/users') || isActive('/admin/audit')) ? 'var(--accent-dim)' : 'transparent',
                  fontSize: 14, fontWeight: 500, cursor: 'default',
                }}>Admin ▾</span>
                {showAdmin && (
                  <div style={{
                    position: 'absolute', top: '100%', left: 0, minWidth: 160, zIndex: 200,
                    background: 'var(--bg-card)', border: '1px solid var(--border)',
                    borderRadius: 'var(--radius)', padding: 4, marginTop: 4,
                    boxShadow: '0 8px 24px rgba(0,0,0,0.4)',
                  }}>
                    <Link to="/admin/users" onClick={() => setShowAdmin(false)} style={{
                      display: 'block', padding: '8px 12px', borderRadius: 'var(--radius-sm)',
                      color: 'var(--text-secondary)', fontSize: 13, textDecoration: 'none',
                    }}>Users</Link>
                    <Link to="/admin/audit" onClick={() => setShowAdmin(false)} style={{
                      display: 'block', padding: '8px 12px', borderRadius: 'var(--radius-sm)',
                      color: 'var(--text-secondary)', fontSize: 13, textDecoration: 'none',
                    }}>Audit Logs</Link>
                  </div>
                )}
              </div>
            )}
          </nav>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginLeft: 'auto' }}>
            <span style={{ color: 'var(--text-secondary)', fontSize: 13 }}>
              {user?.fullName}
            </span>
            <span className={`badge ${user?.role === 'ADMIN' ? 'badge-warning' : 'badge-info'}`} style={{ fontSize: 11 }}>
              {user?.role}
            </span>
            <button onClick={handleLogout} className="btn-secondary btn-sm">
              Logout
            </button>
          </div>
        </div>
      </header>
      <main style={{ flex: 1, background: 'var(--bg-primary)' }}>
        <Outlet />
      </main>
    </div>
  );
}
