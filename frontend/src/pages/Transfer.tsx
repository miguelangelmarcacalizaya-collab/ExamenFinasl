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
      <div className="page-container">
        <h2>Confirm Transfer</h2>
        <div className="card">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div><span className="text-muted">Recipient</span><p>{pending.recipient_name || form.destinatario}</p></div>
            <div><span className="text-muted">Amount</span><p style={{ fontSize: 24, fontWeight: 700, color: 'var(--accent)' }}>{form.monto} Bs</p></div>
            <div><span className="text-muted">Description</span><p>{form.descripcion || '—'}</p></div>
            {pending.requiere_totp && (
              <div className="form-group" style={{ marginTop: 8 }}>
                <label>TOTP Code</label>
                <input value={totpCode} onChange={e => setTotpCode(e.target.value)} placeholder="000000" maxLength={6} required />
              </div>
            )}
          </div>
          {msg && <p className="msg-error" style={{ marginTop: 12 }}>{msg}</p>}
          <div className="flex gap-8" style={{ marginTop: 16 }}>
            <button onClick={confirmTransfer} className="btn-primary">Confirm Transfer</button>
            <button onClick={() => { setStep('form'); setPending(null); }} className="btn-secondary">Cancel</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <h2>Send Money</h2>
      {msg && <p className="msg-error">{msg}</p>}
      <div className="card">
        <form onSubmit={createTransfer}>
          <div className="form-group">
            <label>Recipient Email</label>
            <input value={form.destinatario} onChange={e => setForm({ ...form, destinatario: e.target.value })} placeholder="email@example.com" required />
          </div>
          <div className="form-group">
            <label>Amount (Bs)</label>
            <input value={form.monto} onChange={e => setForm({ ...form, monto: e.target.value })} type="number" step="0.01" min="1" max="5000" placeholder="1 – 5000" required />
          </div>
          <div className="form-group">
            <label>Description (optional)</label>
            <input value={form.descripcion} onChange={e => setForm({ ...form, descripcion: e.target.value })} placeholder="What's this for?" />
          </div>
          <button type="submit" className="btn-primary">Review Transfer</button>
        </form>
      </div>
    </div>
  );
}
