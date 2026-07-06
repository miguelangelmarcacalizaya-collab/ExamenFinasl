import { useEffect, useState, FormEvent } from 'react';
import client from '../api/client';

export function Wallet() {
  const [wallet, setWallet] = useState<any>(null);
  const [amount, setAmount] = useState('');
  const [msg, setMsg] = useState('');

  useEffect(() => {
    client.get('/wallet').then(r => setWallet(r.data));
  }, []);

  const topUp = async (e: FormEvent) => {
    e.preventDefault();
    setMsg('');
    try {
      const res = await client.post('/wallet/topup', { amount: Number(amount) });
      setWallet({ ...wallet, balance: res.data.balance });
      setMsg(`Topup successful! New balance: ${res.data.balance} Bs`);
      setAmount('');
    } catch (err: any) { setMsg(err.response?.data?.message || 'Error'); }
  };

  return (
    <div className="page-container">
      <h2>Wallet</h2>
      <div className="card">
        <div className="card-header">
          <span style={{ color: 'var(--text-secondary)', fontSize: 14 }}>Available Balance</span>
        </div>
        <p className="balance-display">{wallet ? `${wallet.balance}` : '—'} <span className="currency">Bs</span></p>
      </div>
      {msg && <p className={msg.includes('successful') || msg.includes('New balance') ? 'msg-success' : 'msg-error'}>{msg}</p>}
      <div className="card">
        <div className="card-header">
          <span style={{ color: 'var(--text-secondary)', fontSize: 14 }}>Top Up</span>
        </div>
        <form onSubmit={topUp} style={{ display: 'flex', gap: 12, alignItems: 'flex-end' }}>
          <div className="form-group" style={{ flex: 1, marginBottom: 0 }}>
            <input value={amount} onChange={e => setAmount(e.target.value)} type="number" step="0.01" min="1" placeholder="Amount in Bs" required />
          </div>
          <button type="submit" className="btn-primary">Add Funds</button>
        </form>
      </div>
    </div>
  );
}
