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
    <div>
      <h2>Admin: Users</h2>
      <Link to="/admin/audit" style={{ marginBottom: 12, display: 'inline-block' }}>View Audit Logs</Link>
      {data && (
        <>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead><tr style={{ background: '#1a1a2e', color: '#fff' }}>
              <th style={{ padding: 8, border: '1px solid #ccc' }}>Name</th>
              <th style={{ padding: 8, border: '1px solid #ccc' }}>Email</th>
              <th style={{ padding: 8, border: '1px solid #ccc' }}>CI</th>
              <th style={{ padding: 8, border: '1px solid #ccc' }}>Phone</th>
              <th style={{ padding: 8, border: '1px solid #ccc' }}>Role</th>
              <th style={{ padding: 8, border: '1px solid #ccc' }}>MFA</th>
              <th style={{ padding: 8, border: '1px solid #ccc' }}>Blocked</th>
              <th style={{ padding: 8, border: '1px solid #ccc' }}>Actions</th>
            </tr></thead>
            <tbody>
              {data.users.map((u: any) => (
                <tr key={u.uuid}>
                  <td style={{ padding: 8, border: '1px solid #ccc' }}>{u.fullName}</td>
                  <td style={{ padding: 8, border: '1px solid #ccc' }}>{u.email}</td>
                  <td style={{ padding: 8, border: '1px solid #ccc' }}>{u.ci}</td>
                  <td style={{ padding: 8, border: '1px solid #ccc' }}>{u.phone}</td>
                  <td style={{ padding: 8, border: '1px solid #ccc' }}>{u.role}</td>
                  <td style={{ padding: 8, border: '1px solid #ccc' }}>{u.mfaEnabled ? 'Yes' : 'No'}</td>
                  <td style={{ padding: 8, border: '1px solid #ccc' }}>{u.isBlocked ? 'Yes' : 'No'}</td>
                  <td style={{ padding: 8, border: '1px solid #ccc' }}>
                    <button onClick={() => toggleBlock(u.uuid, u.isBlocked)} style={{ padding: '4px 8px', background: u.isBlocked ? '#4caf50' : '#e94560', color: '#fff', border: 'none', cursor: 'pointer' }}>
                      {u.isBlocked ? 'Unblock' : 'Block'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div style={{ marginTop: 12, display: 'flex', gap: 8 }}>
            <button disabled={page <= 1} onClick={() => setPage(p => p - 1)} style={{ padding: '4px 12px' }}>Prev</button>
            <span>Page {data.page}</span>
            <button disabled={data.users.length < 20} onClick={() => setPage(p => p + 1)} style={{ padding: '4px 12px' }}>Next</button>
          </div>
        </>
      )}
    </div>
  );
}
