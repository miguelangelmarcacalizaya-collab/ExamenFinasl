import { useEffect, useState, FormEvent } from 'react';
import client from '../api/client';
import { useAuth } from '../context/AuthContext';

export function Dashboard() {
  const { user, refreshUser } = useAuth();
  const [wallet, setWallet] = useState<any>(null);
  const [mfaQr, setMfaQr] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [mfaMsg, setMfaMsg] = useState('');
  const [disableMsg, setDisableMsg] = useState('');

  useEffect(() => {
    client.get('/wallet').then(r => setWallet(r.data));
  }, []);

  const enableMfa = async () => {
    try {
      const res = await client.post('/auth/mfa/enable');
      setMfaQr(res.data.qrCode);
    } catch (err: any) { setMfaMsg(err.response?.data?.message || 'Error'); }
  };

  const verifyMfaSetup = async (e: FormEvent) => {
    e.preventDefault();
    setMfaMsg('');
    try {
      await client.post('/auth/mfa/verify-setup', { totpCode });
      setMfaMsg('MFA activated successfully!');
      setMfaQr('');
      setTotpCode('');
      refreshUser();
    } catch (err: any) { setMfaMsg(err.response?.data?.message || 'Error'); }
  };

  const disableMfa = async () => {
    setDisableMsg('');
    try {
      await client.post('/auth/mfa/disable');
      setDisableMsg('MFA disabled');
      refreshUser();
    } catch (err: any) { setDisableMsg(err.response?.data?.message || 'Error'); }
  };

  return (
    <div className="page-container">
      <h2>Dashboard</h2>
      {user && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card">
            <div className="card-header">
              <span style={{ color: 'var(--text-secondary)', fontSize: 14 }}>Profile</span>
              <span className={`badge ${user.role === 'ADMIN' ? 'badge-warning' : 'badge-info'}`}>{user.role}</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <div>
                <p className="text-muted">Name</p>
                <p>{user.fullName}</p>
              </div>
              <div>
                <p className="text-muted">Email</p>
                <p>{user.email}</p>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <span style={{ color: 'var(--text-secondary)', fontSize: 14 }}>Wallet</span>
            </div>
            <p className="balance-display">{wallet ? `${wallet.balance}` : '—'} <span className="currency">Bs</span></p>
          </div>

          <div className="card">
            <div className="card-header">
              <span style={{ color: 'var(--text-secondary)', fontSize: 14 }}>Security</span>
              <span className={`badge ${user.mfaEnabled ? 'badge-success' : 'badge-warning'}`}>
                {user.mfaEnabled ? 'MFA Active' : 'MFA Off'}
              </span>
            </div>
            {!user.mfaEnabled && !mfaQr && (
              <button onClick={enableMfa} className="btn-primary">Enable MFA</button>
            )}
            {user.mfaEnabled && (
              <button onClick={disableMfa} className="btn-danger btn-sm">Disable MFA</button>
            )}
            {mfaMsg && <p className={mfaMsg.includes('successfully') ? 'msg-success mt-16' : 'msg-error mt-16'}>{mfaMsg}</p>}
            {disableMsg && <p className={disableMsg.includes('disabled') ? 'msg-success mt-16' : 'msg-error mt-16'}>{disableMsg}</p>}
            {mfaQr && (
              <div className="qr-container">
                <p className="text-secondary" style={{ fontSize: 14 }}>Scan with Google Authenticator</p>
                <img src={mfaQr} alt="MFA QR" style={{ width: 180, height: 180 }} />
                <form onSubmit={verifyMfaSetup} style={{ width: '100%', maxWidth: 240 }}>
                  <div className="form-group">
                    <input value={totpCode} onChange={e => setTotpCode(e.target.value)} placeholder="000000" maxLength={6} required />
                  </div>
                  <button type="submit" className="btn-primary w-full">Verify & Activate</button>
                </form>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
