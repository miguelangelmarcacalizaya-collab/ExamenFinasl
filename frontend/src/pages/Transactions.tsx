import { useEffect, useState } from 'react';
import client from '../api/client';

export function Transactions() {
  const [data, setData] = useState<any>(null);
  const [page, setPage] = useState(1);
  const [type, setType] = useState('');

  useEffect(() => {
    client.get(`/transactions?page=${page}&limit=20${type ? `&type=${type}` : ''}`).then(r => setData(r.data));
  }, [page, type]);

  const typeLabel = (t: string) => {
    const labels: Record<string, string> = { RECARGA: 'Top Up', ENVIO: 'Sent', RECEPCION: 'Received' };
    return labels[t] || t;
  };

  const typeBadge = (t: string) => {
    const classes: Record<string, string> = {
      RECARGA: 'badge-info', ENVIO: 'badge-warning', RECEPCION: 'badge-success',
    };
    return classes[t] || 'badge-info';
  };

  return (
    <div className="page-container">
      <h2>Transaction History</h2>
      <div className="flex flex-center gap-12" style={{ marginBottom: 16 }}>
        <select value={type} onChange={e => { setType(e.target.value); setPage(1); }} style={{ width: 'auto', minWidth: 160 }}>
          <option value="">All types</option>
          <option value="RECARGA">Top Ups</option>
          <option value="ENVIO">Sent</option>
          <option value="RECEPCION">Received</option>
        </select>
      </div>
      {data && (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Type</th>
                <th>Amount</th>
                <th>Counterparty</th>
                <th>Balance</th>
              </tr>
            </thead>
            <tbody>
              {data.transactions.length === 0 && (
                <tr><td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 32 }}>No transactions yet</td></tr>
              )}
              {data.transactions.map((tx: any) => (
                <tr key={tx.uuid}>
                  <td style={{ whiteSpace: 'nowrap', color: 'var(--text-secondary)' }}>{new Date(tx.createdAt).toLocaleDateString()}</td>
                  <td><span className={`badge ${typeBadge(tx.type)}`}>{typeLabel(tx.type)}</span></td>
                  <td style={{ fontWeight: 600 }}>{tx.amount} Bs</td>
                  <td style={{ color: 'var(--text-secondary)' }}>{tx.counterpartyName || '—'}</td>
                  <td style={{ color: 'var(--text-secondary)' }}>{tx.balanceAfter} Bs</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="flex flex-center gap-12" style={{ padding: '12px 16px', borderTop: '1px solid var(--border)', background: 'var(--bg-secondary)' }}>
            <button disabled={page <= 1} onClick={() => setPage(p => p - 1)} className="btn-secondary btn-sm">Prev</button>
            <span className="text-secondary" style={{ fontSize: 13 }}>Page {data.page} of {data.totalPages}</span>
            <button disabled={page >= data.totalPages} onClick={() => setPage(p => p + 1)} className="btn-secondary btn-sm">Next</button>
            <span className="text-muted" style={{ fontSize: 12, marginLeft: 8 }}>Total: {data.total}</span>
          </div>
        </div>
      )}
    </div>
  );
}
