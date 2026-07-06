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
    <div className="auth-page">
      <div className="auth-card">
        <h1><span className="logo-text">SecureWallet</span></h1>
        <p className="subtitle">{mfaTicket ? 'Enter your TOTP code' : 'Sign in to your account'}</p>
        {error && <p className="msg-error">{error}</p>}
        <form onSubmit={handleSubmit}>
          {!mfaTicket ? (
            <>
              <div className="form-group">
                <label>Email</label>
                <input value={email} onChange={e => setEmail(e.target.value)} placeholder="your@email.com" required />
              </div>
              <div className="form-group">
                <label>Password</label>
                <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" required />
              </div>
              <button type="submit" className="btn-primary w-full" style={{ marginTop: 8 }}>Sign In</button>
            </>
          ) : (
            <>
              <div className="form-group">
                <label>Authentication Code</label>
                <input value={totpCode} onChange={e => setTotpCode(e.target.value)} placeholder="000000" maxLength={6} required />
              </div>
              <button type="submit" className="btn-primary w-full" style={{ marginTop: 8 }}>Verify</button>
            </>
          )}
        </form>
        {!mfaTicket && (
          <p className="text-center text-secondary" style={{ marginTop: 20, fontSize: 14 }}>
            Don't have an account? <Link to="/register">Create one</Link>
          </p>
        )}
      </div>
    </div>
  );
}
