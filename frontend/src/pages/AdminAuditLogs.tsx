import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import client from '../api/client';

export function AdminAuditLogs() {
  const [data, setData] = useState<any>(null);
  const [page, setPage] = useState(1);

  useEffect(() => {
    client.get(`/admin/audit-logs?page=${page}&limit=50`).then(r => setData(r.data));
  }, [page]);

  return (
    <div>
      <h2>Admin: Audit Logs</h2>
      <Link to="/admin/users" style={{ marginBottom: 12, display: 'inline-block' }}>Back to Users</Link>
      {data && (
        <>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead><tr style={{ background: '#1a1a2e', color: '#fff' }}>
              <th style={{ padding: 6, border: '1px solid #ccc' }}>Date</th>
              <th style={{ padding: 6, border: '1px solid #ccc' }}>Action</th>
              <th style={{ padding: 6, border: '1px solid #ccc' }}>User</th>
              <th style={{ padding: 6, border: '1px solid #ccc' }}>Details</th>
              <th style={{ padding: 6, border: '1px solid #ccc' }}>IP</th>
              <th style={{ padding: 6, border: '1px solid #ccc' }}>User-Agent</th>
            </tr></thead>
            <tbody>
              {data.logs.map((log: any) => (
                <tr key={log.id}>
                  <td style={{ padding: 6, border: '1px solid #ccc' }}>{new Date(log.createdAt).toLocaleString()}</td>
                  <td style={{ padding: 6, border: '1px solid #ccc' }}>{log.action}</td>
                  <td style={{ padding: 6, border: '1px solid #ccc' }}>{log.userEmail || '-'}</td>
                  <td style={{ padding: 6, border: '1px solid #ccc' }}>{log.details}</td>
                  <td style={{ padding: 6, border: '1px solid #ccc' }}>{log.ip || '-'}</td>
                  <td style={{ padding: 6, border: '1px solid #ccc', maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis' }}>{log.userAgent || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div style={{ marginTop: 12, display: 'flex', gap: 8 }}>
            <button disabled={page <= 1} onClick={() => setPage(p => p - 1)} style={{ padding: '4px 12px' }}>Prev</button>
            <span>Page {data.page}</span>
            <button disabled={data.logs.length < 50} onClick={() => setPage(p => p + 1)} style={{ padding: '4px 12px' }}>Next</button>
          </div>
        </>
      )}
    </div>
  );
}
