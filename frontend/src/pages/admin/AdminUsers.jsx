import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Crown,
  Loader2,
  Search,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserX,
  Users,
  X,
} from 'lucide-react';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { TableSkeleton } from '../../components/Loader';
import EmptyState from '../../components/EmptyState';
import ConfirmDialog from '../../components/ConfirmDialog';
import { formatDate, formatINR, getErrorMessage } from '../../utils/format';

const AdminUsers = () => {
  const { user: currentUser } = useAuth();
  const { notify } = useToast();

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState('all');
  const [dialog, setDialog] = useState(null);
  const [working, setWorking] = useState(false);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/admin/users');
      setUsers(data.users);
    } catch (err) {
      const message = getErrorMessage(err);
      setError(message);
      notify(message, 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const counts = useMemo(
    () => ({
      all: users.length,
      admin: users.filter((user) => user.role === 'admin').length,
      user: users.filter((user) => user.role === 'user').length,
    }),
    [users]
  );

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return users.filter((user) => {
      if (tab !== 'all' && user.role !== tab) return false;
      if (!term) return true;
      return user.name.toLowerCase().includes(term) || user.email.toLowerCase().includes(term);
    });
  }, [users, tab, search]);

  const handleConfirm = async () => {
    if (!dialog) return;
    setWorking(true);
    const { type, user } = dialog;

    try {
      if (type === 'delete') {
        await api.delete(`/admin/users/${user._id}`);
        setUsers((current) => current.filter((item) => item._id !== user._id));
        notify('User deleted successfully');
      } else {
        const nextRole = user.role === 'admin' ? 'user' : 'admin';
        const { data } = await api.put(`/admin/users/${user._id}/role`, { role: nextRole });
        setUsers((current) =>
          current.map((item) => (item._id === user._id ? { ...item, ...data.user } : item))
        );
        notify(data.message || 'Role updated');
      }
      setDialog(null);
    } catch (err) {
      notify(getErrorMessage(err), 'error');
    } finally {
      setWorking(false);
    }
  };

  const initials = (name = 'U') =>
    name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join('');

  const isSelf = (user) => user._id === currentUser?._id;

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <span className="eyebrow">People</span>
          <h1>Users</h1>
          <p>{counts.all} registered account{counts.all === 1 ? '' : 's'} · {counts.admin} admin{counts.admin === 1 ? '' : 's'}.</p>
        </div>
      </div>

      <div className="admin-inline-stats">
        <div>
          <span className="inline-stat-icon indigo"><Users size={17} /></span>
          <div><span>Total accounts</span><strong>{counts.all}</strong></div>
        </div>
        <div>
          <span className="inline-stat-icon emerald"><UserCheck size={17} /></span>
          <div><span>Students</span><strong>{counts.user}</strong></div>
        </div>
        <div>
          <span className="inline-stat-icon amber"><Crown size={17} /></span>
          <div><span>Administrators</span><strong>{counts.admin}</strong></div>
        </div>
      </div>

      <div className="admin-toolbar">
        <div className="admin-search">
          <Search size={17} />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by name or email…"
            aria-label="Search users"
          />
          {search && (
            <button type="button" className="icon-btn search-clear" onClick={() => setSearch('')} aria-label="Clear search">
              <X size={15} />
            </button>
          )}
        </div>
      </div>

      <div className="tabs admin-tabs" role="tablist" aria-label="Filter users by role">
        {[
          { id: 'all', label: 'All users' },
          { id: 'user', label: 'Students' },
          { id: 'admin', label: 'Admins' },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            className={`tab ${tab === item.id ? 'active' : ''}`}
            onClick={() => setTab(item.id)}
          >
            {item.label}
            <span className="tab-count">{counts[item.id] || 0}</span>
          </button>
        ))}
      </div>

      <div className="admin-panel no-pad">
        {error ? (
          <div className="inline-error">
            <p>{error}</p>
            <button type="button" className="btn btn-primary btn-sm" onClick={fetchUsers}>
              Try again
            </button>
          </div>
        ) : loading ? (
          <div className="admin-pad">
            <TableSkeleton rows={5} cols={5} />
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No users found"
            text="Try a different search or role filter."
          />
        ) : (
          <div className="table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Role</th>
                  <th>Phone</th>
                  <th>Orders</th>
                  <th>Spent</th>
                  <th>Joined</th>
                  <th className="align-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((user) => (
                  <tr key={user._id}>
                    <td>
                      <div className="table-user">
                        <span className="avatar small">{initials(user.name)}</span>
                        <div>
                          <span className="table-primary">
                            {user.name}
                            {isSelf(user) && <em className="mini-tag">You</em>}
                          </span>
                          <span className="table-sub">{user.email}</span>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className={`role-badge ${user.role}`}>
                        {user.role === 'admin' ? <ShieldCheck size={12} /> : null}
                        {user.role === 'admin' ? 'Admin' : 'Student'}
                      </span>
                    </td>
                    <td>{user.phone || '—'}</td>
                    <td>{user.orderCount || 0}</td>
                    <td className="table-strong">{formatINR(user.totalSpent || 0)}</td>
                    <td className="nowrap">{formatDate(user.createdAt)}</td>
                    <td className="align-right">
                      <div className="table-actions">
                        <button
                          type="button"
                          className="table-action-btn wide"
                          onClick={() => setDialog({ type: 'role', user })}
                          disabled={isSelf(user) || user._id === working}
                          title={user.role === 'admin' ? 'Remove admin access' : 'Make administrator'}
                        >
                          {user._id === working ? (
                            <Loader2 size={15} className="spinner" />
                          ) : user.role === 'admin' ? (
                            <UserX size={15} />
                          ) : (
                            <Crown size={15} />
                          )}
                          {user.role === 'admin' ? 'Demote' : 'Make admin'}
                        </button>
                        <button
                          type="button"
                          className="table-action-btn danger"
                          onClick={() => setDialog({ type: 'delete', user })}
                          disabled={isSelf(user) || user._id === working}
                          title="Delete user"
                          aria-label={`Delete ${user.name}`}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(dialog)}
        title={dialog?.type === 'delete' ? 'Delete this user?' : dialog?.user?.role === 'admin' ? 'Remove admin access?' : 'Grant admin access?'}
        message={
          dialog?.type === 'delete'
            ? `“${dialog?.user?.name}” and all their cart, wishlist and orders will be permanently deleted.`
            : dialog?.user?.role === 'admin'
              ? `“${dialog?.user?.name}” will lose access to the admin dashboard.`
              : `“${dialog?.user?.name}” will be able to manage products, orders and users.`
        }
        confirmLabel={
          dialog?.type === 'delete'
            ? 'Delete user'
            : dialog?.user?.role === 'admin'
              ? 'Remove access'
              : 'Make admin'
        }
        danger={dialog?.type === 'delete'}
        loading={working}
        onCancel={() => setDialog(null)}
        onConfirm={handleConfirm}
      />
    </div>
  );
};

export default AdminUsers;
