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
    <div className="page-container">
      <h2>Audit Logs</h2>
      <div style={{ marginBottom: 16 }}>
        <Link to="/admin/users" className="btn-secondary btn-sm" style={{ textDecoration: 'none' }}>← Users</Link>
      </div>
      {data && (
        <div className="card" style={{ padding: 0, overflow: 'auto' }}>
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Action</th>
                <th>User</th>
                <th>Details</th>
                <th>IP</th>
              </tr>
            </thead>
            <tbody>
              {data.logs.length === 0 && (
                <tr><td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 32 }}>No logs yet</td></tr>
              )}
              {data.logs.map((log: any) => (
                <tr key={log.id}>
                  <td style={{ whiteSpace: 'nowrap', color: 'var(--text-secondary)', fontSize: 13 }}>{new Date(log.createdAt).toLocaleString()}</td>
                  <td><span className="badge badge-info">{log.action}</span></td>
                  <td style={{ color: 'var(--text-secondary)' }}>{log.userEmail || '—'}</td>
                  <td style={{ color: 'var(--text-secondary)', maxWidth: 250, overflow: 'hidden', textOverflow: 'ellipsis' }}>{log.details}</td>
                  <td style={{ color: 'var(--text-muted)', fontSize: 13 }}>{log.ip || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="flex flex-center gap-12" style={{ padding: '12px 16px', borderTop: '1px solid var(--border)', background: 'var(--bg-secondary)' }}>
            <button disabled={page <= 1} onClick={() => setPage(p => p - 1)} className="btn-secondary btn-sm">Prev</button>
            <span className="text-secondary" style={{ fontSize: 13 }}>Page {data.page}</span>
            <button disabled={data.logs.length < 50} onClick={() => setPage(p => p + 1)} className="btn-secondary btn-sm">Next</button>
          </div>
        </div>
      )}
    </div>
  );
}
