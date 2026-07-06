import { useEffect, useState, FormEvent } from 'react';
import client from '../api/client';
import { useAuth } from '../context/AuthContext';

export function Dashboard() {
  const { user, refreshUser } = useAuth();
  const [wallet, setWallet] = useState<any>(null);
  const [mfaQr, setMfaQr] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [mfaMsg, setMfaMsg] = useState('');

  useEffect(() => {
    client.get('/wallet').then(r => setWallet(r.data));
  }, []);

  const enableMfa = async () => {
    try {
      const res = await client.post('/auth/mfa/enable');
      setMfaQr(res.data.qrCode);
    } catch (err: any) { alert(err.response?.data?.message || 'Error'); }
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

  return (
    <div>
      <h2>Dashboard</h2>
      {user && (
        <div>
          <p><strong>Name:</strong> {user.fullName}</p>
          <p><strong>Email:</strong> {user.email}</p>
          <p><strong>Role:</strong> {user.role}</p>
          <p><strong>Balance:</strong> {wallet ? `${wallet.balance} Bs` : 'Loading...'}</p>
          <p><strong>MFA:</strong> {user.mfaEnabled ? 'Enabled' : 'Disabled'}</p>
          {!user.mfaEnabled && !mfaQr && (
            <button onClick={enableMfa} style={{ padding: '8px 16px', background: '#0f3460', color: '#fff', border: 'none', cursor: 'pointer' }}>Enable MFA</button>
          )}
          {mfaQr && (
            <div>
              <p>Scan with Google Authenticator, then enter the 6-digit code:</p>
              <img src={mfaQr} alt="MFA QR Code" style={{ width: 200, height: 200 }} />
              <form onSubmit={verifyMfaSetup}>
                <input value={totpCode} onChange={e => setTotpCode(e.target.value)} placeholder="000000" maxLength={6} required style={{ padding: 8, margin: '4px 0' }} />
                <button type="submit" style={{ padding: '8px 16px', background: '#0f3460', color: '#fff', border: 'none', cursor: 'pointer' }}>Verify & Activate</button>
              </form>
              {mfaMsg && <p style={{ color: mfaMsg.includes('successfully') ? 'green' : 'red' }}>{mfaMsg}</p>}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
