import React, { useEffect, useState } from 'react';
import { Users } from 'lucide-react';
import api, { getApiError } from '../services/api';
import { useToast } from '../context/ToastContext';
import LoadingSpinner from '../components/LoadingSpinner';

export default function AdminUsersPage() {
  const { showToast } = useToast();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    api
      .get('/admin/users')
      .then((res) => setUsers(res.data.items || []))
      .catch((err) => showToast(getApiError(err), 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const updateUser = async (id, patch) => {
    try {
      await api.put(`/admin/users/${id}`, patch);
      showToast('User updated successfully.', 'success');
      load();
    } catch (err) {
      showToast(getApiError(err, 'Could not update user.'), 'error');
    }
  };

  if (loading) return <LoadingSpinner fullHeight label="Loading users..." />;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Users className="h-7 w-7 text-theme-cyan" />
        <div>
          <h1 className="text-2xl font-extrabold text-theme-ink">Manage Users</h1>
          <p className="text-sm text-theme-body">Control roles and account activation status.</p>
        </div>
      </div>

      <div className="glass-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead
              className="text-xs uppercase tracking-wider text-theme-body"
              style={{ backgroundColor: 'var(--bg-elevated)' }}
            >
              <tr>
                <th className="px-5 py-3.5">User</th>
                <th className="px-5 py-3.5">Role</th>
                <th className="px-5 py-3.5 text-center">Submissions</th>
                <th className="px-5 py-3.5 text-center">Verified Skills</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y" style={{ borderColor: 'var(--border-color)' }}>
              {users.map((u) => (
                <tr key={u.id} className="transition-colors hover:bg-theme-elevated/40" style={{ borderColor: 'var(--border-color)' }}>
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-theme-ink">{u.full_name}</p>
                      {u.is_demo && (
                        <span className="tone-amber rounded px-1.5 py-0.5 text-[10px] font-semibold">
                          Demo
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-theme-body">{u.email}</p>
                  </td>
                  <td className="px-5 py-4">
                    <select
                      value={u.role}
                      onChange={(e) => updateUser(u.id, { role: e.target.value })}
                      className="input-field w-28 py-1.5 text-xs font-semibold"
                    >
                      <option value="student">student</option>
                      <option value="mentor">mentor</option>
                      <option value="admin">admin</option>
                    </select>
                  </td>
                  <td className="px-5 py-4 text-center font-mono text-theme-body">{u.submissions_count}</td>
                  <td className="px-5 py-4 text-center font-mono font-semibold text-theme-emerald">
                    {u.verified_skills_count}
                  </td>
                  <td className="px-5 py-4">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        u.is_active ? 'tone-emerald' : 'tone-coral'
                      }`}
                    >
                      {u.is_active ? 'Active' : 'Disabled'}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-right">
                    <button
                      onClick={() => updateUser(u.id, { is_active: !u.is_active })}
                      className={u.is_active ? 'btn-danger py-1.5 text-xs' : 'btn-success py-1.5 text-xs'}
                    >
                      {u.is_active ? 'Deactivate' : 'Reactivate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
