import { useEffect, useState } from 'react';
import client from '../api/client';

export function Transactions() {
  const [data, setData] = useState<any>(null);
  const [page, setPage] = useState(1);
  const [type, setType] = useState('');

  useEffect(() => {
    client.get(`/transactions?page=${page}&limit=20${type ? `&type=${type}` : ''}`).then(r => setData(r.data));
  }, [page, type]);

  return (
    <div>
      <h2>Transaction History</h2>
      <div style={{ marginBottom: 12 }}>
        <select value={type} onChange={e => { setType(e.target.value); setPage(1); }} style={{ padding: 8 }}>
          <option value="">All types</option>
          <option value="RECARGA">Recarga</option>
          <option value="ENVIO">Envío</option>
          <option value="RECEPCION">Recepción</option>
        </select>
      </div>
      {data && (
        <>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead><tr style={{ background: '#1a1a2e', color: '#fff' }}>
              <th style={{ padding: 8, border: '1px solid #ccc' }}>Date</th>
              <th style={{ padding: 8, border: '1px solid #ccc' }}>Type</th>
              <th style={{ padding: 8, border: '1px solid #ccc' }}>Amount</th>
              <th style={{ padding: 8, border: '1px solid #ccc' }}>Counterparty</th>
              <th style={{ padding: 8, border: '1px solid #ccc' }}>Balance</th>
              <th style={{ padding: 8, border: '1px solid #ccc' }}>Description</th>
            </tr></thead>
            <tbody>
              {data.transactions.map((tx: any) => (
                <tr key={tx.uuid}>
                  <td style={{ padding: 8, border: '1px solid #ccc' }}>{new Date(tx.createdAt).toLocaleString()}</td>
                  <td style={{ padding: 8, border: '1px solid #ccc' }}>{tx.type}</td>
                  <td style={{ padding: 8, border: '1px solid #ccc' }}>{tx.amount} Bs</td>
                  <td style={{ padding: 8, border: '1px solid #ccc' }}>{tx.counterpartyName || '-'}</td>
                  <td style={{ padding: 8, border: '1px solid #ccc' }}>{tx.balanceAfter} Bs</td>
                  <td style={{ padding: 8, border: '1px solid #ccc' }}>{tx.description}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div style={{ marginTop: 12, display: 'flex', gap: 8, alignItems: 'center' }}>
            <button disabled={page <= 1} onClick={() => setPage(p => p - 1)} style={{ padding: '4px 12px' }}>Prev</button>
            <span>Page {data.page} of {data.totalPages}</span>
            <button disabled={page >= data.totalPages} onClick={() => setPage(p => p + 1)} style={{ padding: '4px 12px' }}>Next</button>
            <span>Total: {data.total} transactions</span>
          </div>
        </>
      )}
    </div>
  );
}
