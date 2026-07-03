import { Outlet, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div>
      <nav style={{ display: 'flex', gap: 16, padding: 12, background: '#1a1a2e', color: '#eee', alignItems: 'center' }}>
        <strong>SecureWallet</strong>
        <Link to="/dashboard" style={{ color: '#eee' }}>Dashboard</Link>
        <Link to="/wallet" style={{ color: '#eee' }}>Wallet</Link>
        <Link to="/transfer" style={{ color: '#eee' }}>Transfer</Link>
        <Link to="/transactions" style={{ color: '#eee' }}>History</Link>
        {user?.role === 'ADMIN' && <Link to="/admin/users" style={{ color: '#eee' }}>Admin</Link>}
        <span style={{ marginLeft: 'auto' }}>{user?.fullName} ({user?.role})</span>
        <button onClick={handleLogout} style={{ background: '#e94560', color: '#fff', border: 'none', padding: '4px 12px', cursor: 'pointer' }}>Logout</button>
      </nav>
      <main style={{ padding: 20, maxWidth: 900, margin: '0 auto' }}>
        <Outlet />
      </main>
    </div>
  );
}
