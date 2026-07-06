import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import client from '../api/client';

export function AdminUsers() {
  const [data, setData] = useState<any>(null);
  const [page, setPage] = useState(1);

  const load = () => client.get(`/admin/users?page=${page}&limit=20`).then(r => setData(r.data));

  useEffect(() => { load(); }, [page]);

  const toggleBlock = async (uuid: string, current: boolean) => {
    try {
      await client.patch(`/admin/users/${uuid}/block`, { block: !current });
      load();
    } catch (err: any) { alert(err.response?.data?.message || 'Error'); }
  };

  return (
    <div className="page-container">
      <h2>User Management</h2>
      <div style={{ marginBottom: 16 }}>
        <Link to="/admin/audit" className="btn-secondary btn-sm" style={{ textDecoration: 'none' }}>Audit Logs →</Link>
      </div>
      {data && (
        <div className="card" style={{ padding: 0, overflow: 'auto' }}>
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>CI</th>
                <th>Phone</th>
                <th>Role</th>
                <th>MFA</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {data.users.map((u: any) => (
                <tr key={u.uuid}>
                  <td style={{ fontWeight: 500 }}>{u.fullName}</td>
                  <td style={{ color: 'var(--text-secondary)' }}>{u.email}</td>
                  <td style={{ color: 'var(--text-secondary)' }}>{u.ci}</td>
                  <td style={{ color: 'var(--text-secondary)' }}>{u.phone}</td>
                  <td><span className={`badge ${u.role === 'ADMIN' ? 'badge-warning' : 'badge-info'}`}>{u.role}</span></td>
                  <td><span className={`badge ${u.mfaEnabled ? 'badge-success' : 'badge-danger'}`}>{u.mfaEnabled ? 'On' : 'Off'}</span></td>
                  <td><span className={`badge ${u.isBlocked ? 'badge-danger' : 'badge-success'}`}>{u.isBlocked ? 'Blocked' : 'Active'}</span></td>
                  <td>
                    <button onClick={() => toggleBlock(u.uuid, u.isBlocked)}
                      className={`btn-sm ${u.isBlocked ? 'btn-success' : 'btn-danger'}`}
                      style={{ background: u.isBlocked ? 'var(--success)' : 'var(--danger)', color: '#fff', border: 'none', padding: '6px 14px', borderRadius: 'var(--radius-full)' }}>
                      {u.isBlocked ? 'Unblock' : 'Block'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="flex flex-center gap-12" style={{ padding: '12px 16px', borderTop: '1px solid var(--border)', background: 'var(--bg-secondary)' }}>
            <button disabled={page <= 1} onClick={() => setPage(p => p - 1)} className="btn-secondary btn-sm">Prev</button>
            <span className="text-secondary" style={{ fontSize: 13 }}>Page {data.page}</span>
            <button disabled={data.users.length < 20} onClick={() => setPage(p => p + 1)} className="btn-secondary btn-sm">Next</button>
          </div>
        </div>
      )}
    </div>
  );
}
