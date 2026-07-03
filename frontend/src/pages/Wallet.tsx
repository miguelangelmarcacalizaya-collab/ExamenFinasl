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
    <div>
      <h2>Wallet</h2>
      {wallet && <p><strong>Balance:</strong> {wallet.balance} Bs</p>}
      {msg && <p style={{ color: msg.includes('successful') ? 'green' : 'red' }}>{msg}</p>}
      <form onSubmit={topUp}>
        <input value={amount} onChange={e => setAmount(e.target.value)} type="number" step="0.01" min="1" placeholder="Amount to add" required style={{ padding: 8, margin: '4px 0' }} />
        <button type="submit" style={{ padding: '8px 16px', marginLeft: 8, background: '#0f3460', color: '#fff', border: 'none', cursor: 'pointer' }}>Top Up</button>
      </form>
    </div>
  );
}
