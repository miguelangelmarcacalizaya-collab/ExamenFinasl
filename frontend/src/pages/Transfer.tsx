import { useState, FormEvent } from 'react';
import { v4 as uuidv4 } from 'uuid';
import client from '../api/client';

export function Transfer() {
  const [form, setForm] = useState({ destinatario: '', monto: '', descripcion: '' });
  const [step, setStep] = useState<'form' | 'confirm'>('form');
  const [pending, setPending] = useState<any>(null);
  const [totpCode, setTotpCode] = useState('');
  const [msg, setMsg] = useState('');

  const createTransfer = async (e: FormEvent) => {
    e.preventDefault();
    setMsg('');
    const idempotencyKey = uuidv4();
    try {
      const res = await client.post('/transfers', {
        destinatario: form.destinatario, monto: Number(form.monto), descripcion: form.descripcion,
      }, { headers: { 'Idempotency-Key': idempotencyKey } });
      setPending(res.data);
      setStep('confirm');
    } catch (err: any) { setMsg(err.response?.data?.message || 'Error'); }
  };

  const confirmTransfer = async () => {
    setMsg('');
    try {
      const res = await client.post(`/transfers/${pending.uuid}/confirm`, {
        totpCode: pending.requiere_totp ? totpCode : undefined,
      });
      setMsg(`Transfer completed! ${res.data.monto} Bs sent to ${res.data.destinatario}. Balance: ${res.data.saldo_restante} Bs`);
      setStep('form');
      setPending(null);
      setTotpCode('');
      setForm({ destinatario: '', monto: '', descripcion: '' });
    } catch (err: any) { setMsg(err.response?.data?.message || 'Error'); }
  };

  if (step === 'confirm' && pending) {
    return (
      <div>
        <h2>Confirm Transfer</h2>
        <p><strong>To:</strong> {pending.recipient_name}</p>
        <p><strong>Amount:</strong> {form.monto} Bs</p>
        <p><strong>Description:</strong> {form.descripcion}</p>
        {pending.requiere_totp && (
          <div><input value={totpCode} onChange={e => setTotpCode(e.target.value)} placeholder="TOTP code (6 digits)" maxLength={6} style={{ padding: 8, margin: '4px 0' }} /></div>
        )}
        <button onClick={confirmTransfer} style={{ padding: '8px 16px', background: '#0f3460', color: '#fff', border: 'none', cursor: 'pointer', marginRight: 8 }}>Confirm</button>
        <button onClick={() => { setStep('form'); setPending(null); }} style={{ padding: '8px 16px' }}>Cancel</button>
        {msg && <p style={{ color: 'red' }}>{msg}</p>}
      </div>
    );
  }

  return (
    <div>
      <h2>Send Money</h2>
      {msg && <p style={{ color: 'red' }}>{msg}</p>}
      <form onSubmit={createTransfer}>
        <div><input value={form.destinatario} onChange={e => setForm({ ...form, destinatario: e.target.value })} placeholder="Recipient email or phone" required style={{ width: '100%', padding: 8, margin: '4px 0' }} /></div>
        <div><input value={form.monto} onChange={e => setForm({ ...form, monto: e.target.value })} type="number" step="0.01" min="1" max="5000" placeholder="Amount (1-5000 Bs)" required style={{ width: '100%', padding: 8, margin: '4px 0' }} /></div>
        <div><input value={form.descripcion} onChange={e => setForm({ ...form, descripcion: e.target.value })} placeholder="Description (optional)" style={{ width: '100%', padding: 8, margin: '4px 0' }} /></div>
        <button type="submit" style={{ padding: '10px 20px', background: '#1a1a2e', color: '#fff', border: 'none', cursor: 'pointer' }}>Review Transfer</button>
      </form>
    </div>
  );
}
