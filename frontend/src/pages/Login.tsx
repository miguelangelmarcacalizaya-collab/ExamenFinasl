import { useState, FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function Login() {
  const { login, loginMfa } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [mfaTicket, setMfaTicket] = useState('');
  const [totpCode, setTotpCode] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      if (mfaTicket) {
        await loginMfa(mfaTicket, totpCode);
        navigate('/dashboard');
        return;
      }
      const res = await login(email, password);
      if (res.requiresMfa) {
        setMfaTicket(res.mfaTicket);
        return;
      }
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || 'Login failed');
    }
  };

  return (
    <div style={{ maxWidth: 400, margin: '60px auto' }}>
      <h1>SecureWallet Login</h1>
      {error && <p style={{ color: 'red' }}>{error}</p>}
      <form onSubmit={handleSubmit}>
        {!mfaTicket ? (
          <>
            <div><input value={email} onChange={e => setEmail(e.target.value)} placeholder="Email" required style={{ width: '100%', padding: 8, margin: '4px 0' }} /></div>
            <div><input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Password" required style={{ width: '100%', padding: 8, margin: '4px 0' }} /></div>
            <button type="submit" style={{ width: '100%', padding: 10, background: '#1a1a2e', color: '#fff', margin: '8px 0' }}>Login</button>
          </>
        ) : (
          <>
            <p>Enter your 6-digit TOTP code from Google Authenticator</p>
            <div><input value={totpCode} onChange={e => setTotpCode(e.target.value)} placeholder="000000" maxLength={6} required style={{ width: '100%', padding: 8, margin: '4px 0' }} /></div>
            <button type="submit" style={{ width: '100%', padding: 10, background: '#1a1a2e', color: '#fff', margin: '8px 0' }}>Verify TOTP</button>
          </>
        )}
      </form>
      <p><Link to="/register">Create account</Link></p>
    </div>
  );
}
