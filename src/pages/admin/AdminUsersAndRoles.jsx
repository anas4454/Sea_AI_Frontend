import { useState, useEffect, useCallback } from 'react';
import { getCachedUserList, getUserApi, createUserApi, updateUserApi } from '../../api/userApi';
import { Plus, Search } from 'lucide-react';

export default function AdminUsersAndRoles() {
  const [users, setUsers] = useState(() => getCachedUserList() || []);
  const [loading, setLoading] = useState(() => !getCachedUserList());
  const [fetchError, setFetchError] = useState('');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  
  const [selectedUser, setSelectedUser] = useState(null);
  const [isCreating, setIsCreating] = useState(false);
  const [formData, setFormData] = useState({ name: '', email: '', password: '', role: 'developer', job_title: '' });
  const [formError, setFormError] = useState('');
  const [formLoading, setFormLoading] = useState(false);

  const fetchUsers = useCallback(async (signal) => {
    const cachedUsers = getCachedUserList(roleFilter, debouncedSearch);
    if (!cachedUsers) setLoading(true);
    setFetchError('');
    try {
      const res = await getUserApi(roleFilter, debouncedSearch);
      if (!res.success || !Array.isArray(res.data)) {
        throw new Error(res.message || 'The server returned an invalid users response.');
      }
      if (signal?.aborted) return;

      setUsers(res.data);
      setSelectedUser((current) => (
        res.data.find((user) => user.id === current?.id) || res.data[0] || null
      ));
    } catch (err) {
      if (signal?.aborted) return;
      console.error('Failed to fetch users:', err);
      setFetchError(err.response?.data?.message || err.message || 'Failed to load users.');
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [roleFilter, debouncedSearch]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => setDebouncedSearch(search), 300);
    return () => window.clearTimeout(timeoutId);
  }, [search]);

  useEffect(() => {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => {
      fetchUsers(controller.signal);
    }, 0);
    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [fetchUsers]);

  // 2. Handle User Creation (Store API)
  const handleCreateUser = async (e) => {
    e.preventDefault();
    setFormError('');
    setFormLoading(true);
    try {
      const res = await createUserApi(formData);
      if (res.success) {
        setIsCreating(false);
        setFormData({ name: '', email: '', password: '', role: 'developer', job_title: '' });
        fetchUsers();
      } else {
        throw new Error(res.message || 'The server did not confirm user creation.');
      }
    } catch (err) {
      setFormError(
        Object.values(err.response?.data?.errors || {}).flat().find((message) => typeof message === 'string')
        || err.response?.data?.message
        || err.message
        || 'Failed to create user.',
      );
    } finally {
      setFormLoading(false);
    }
  };

  // 3. Handle User Update (Update API)
  const handleUpdateUser = async (e) => {
    e.preventDefault();
    if (!selectedUser) return;
    setFormError('');
    setFormLoading(true);
    try {
      const res = await updateUserApi(selectedUser.id, {
        name: selectedUser.name,
        email: selectedUser.email,
        role: selectedUser.role,
        status: selectedUser.status,
      });
      if (res.success) {
        fetchUsers();
      } else {
        throw new Error(res.message || 'The server did not confirm user updates.');
      }
    } catch (err) {
      setFormError(
        Object.values(err.response?.data?.errors || {}).flat().find((message) => typeof message === 'string')
        || err.response?.data?.message
        || err.message
        || 'Failed to update user.',
      );
    } finally {
      setFormLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">Users & roles</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Manage platform user access and role permissions dynamically.
          </p>
        </div>
        <button
          onClick={() => {
            setFormError('');
            setIsCreating(true);
            setSelectedUser(null);
          }}
          className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs rounded-xl shadow-md transition-all flex items-center gap-2 self-start sm:self-auto"
        >
          <Plus size={14} />
          <span>Invite user</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-3 text-slate-400 w-4 h-4" />
          <input
            type="text"
            placeholder="Search name or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="p-2.5 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-700 outline-none"
        >
          <option value="">All Roles</option>
          <option value="developer">Developers</option>
          <option value="team_lead">Team Leads</option>
          <option value="admin">Administrators</option>
        </select>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Dynamic Users Table */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-x-auto">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <span className="px-3 py-1 bg-blue-50 text-blue-700 text-xs font-semibold rounded-md">
              {users.length} Total Users
            </span>
          </div>

          {loading ? (
            <table className="w-full animate-pulse text-left text-xs" aria-label="Loading users">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-400">
                  <th className="p-4">Name / email</th>
                  <th className="p-4">Role</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody aria-hidden="true">
                {['first', 'second', 'third', 'fourth'].map((row) => (
                  <tr key={`user-loading-${row}`} className="border-b border-slate-100">
                    <td className="p-4"><div className="h-4 w-36 rounded bg-slate-100" /></td>
                    <td className="p-4"><div className="h-4 w-20 rounded bg-slate-100" /></td>
                    <td className="p-4"><div className="h-4 w-16 rounded bg-slate-100" /></td>
                    <td className="p-4"><div className="ml-auto h-4 w-12 rounded bg-slate-100" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : fetchError ? (
            <div className="p-8 text-center text-xs text-rose-600" role="alert">
              <p>{fetchError}</p>
              <button onClick={() => fetchUsers()} className="mt-3 font-semibold underline">
                Try again
              </button>
            </div>
          ) : users.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400">No users found.</div>
          ) : (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-400 font-semibold border-b border-slate-200">
                  <th className="p-4">Name / email</th>
                  <th className="p-4">Role</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="p-4">
                      <div className="font-bold text-slate-900">{u.name}</div>
                      <div className="text-[11px] text-slate-400">{u.email}</div>
                    </td>
                    <td className="p-4 uppercase text-[11px] font-bold text-slate-600">{u.role_display}</td>
                    <td className="p-4">
                      <span className={`px-2.5 py-0.5 rounded-md text-[11px] font-semibold ${u.status === 'active' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                        {u.status}
                      </span>
                    </td>
                    <td className="p-4 text-right">
                      <button
                        onClick={() => { setSelectedUser(u); setIsCreating(false); }}
                        className="text-blue-600 hover:underline font-semibold text-xs"
                      >
                        Edit →
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Side Panel: Create or Edit User */}
        <div className="lg:col-span-4 bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-4 self-start">
          {isCreating ? (
            <form onSubmit={handleCreateUser} className="space-y-3">
              <h3 className="font-bold text-slate-900 text-sm border-b pb-2">Invite New User</h3>
              {formError && <p className="text-xs text-rose-500">{formError}</p>}
              <div>
                <label className="text-slate-500 font-semibold block mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>
              <div>
                <label className="text-slate-500 font-semibold block mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>
              <div>
                <label className="text-slate-500 font-semibold block mb-1">Temporary password</label>
                <input
                  type="password"
                  required
                  minLength="8"
                  autoComplete="new-password"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>
              <div>
                <label className="text-slate-500 font-semibold block mb-1">Job title</label>
                <input
                  type="text"
                  value={formData.job_title}
                  onChange={(e) => setFormData({ ...formData, job_title: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>
              <div>
                <label className="text-slate-500 font-semibold block mb-1">Role</label>
                <select
                  value={formData.role}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                >
                  <option value="developer">Developer</option>
                  <option value="team_lead">Team Lead</option>
                  <option value="admin">Administrator</option>
                </select>
              </div>
              <div className="flex gap-2 pt-2">
                <button type="button" onClick={() => { setFormError(''); setIsCreating(false); }} className="flex-1 py-2 bg-slate-100 text-slate-700 rounded-xl text-xs">Cancel</button>
                <button type="submit" disabled={formLoading} className="flex-1 py-2 bg-blue-600 text-white rounded-xl text-xs font-semibold">
                  {formLoading ? 'Creating...' : 'Create'}
                </button>
              </div>
            </form>
          ) : selectedUser ? (
            <form onSubmit={handleUpdateUser} className="space-y-3">
              <div className="flex items-center justify-between border-b pb-2">
                <h3 className="font-bold text-slate-900 text-sm">Edit User</h3>
                <span className="text-[10px] text-slate-400">ID: {selectedUser.id}</span>
              </div>
              {formError && <p className="text-xs text-rose-500">{formError}</p>}
              <div>
                <label className="text-slate-500 font-semibold block mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={selectedUser.name}
                  onChange={(e) => setSelectedUser({ ...selectedUser, name: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>
              <div>
                <label className="text-slate-500 font-semibold block mb-1">Email Address</label>
                <input
                  type="email"
                  value={selectedUser.email}
                  onChange={(e) => setSelectedUser({ ...selectedUser, email: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>
              <div>
                <label className="text-slate-500 font-semibold block mb-1">Role</label>
                <select
                  value={selectedUser.role}
                  onChange={(e) => setSelectedUser({ ...selectedUser, role: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                >
                  <option value="developer">Developer</option>
                  <option value="team_lead">Team Lead</option>
                  <option value="admin">Administrator</option>
                </select>
              </div>
              <div>
                <label className="text-slate-500 font-semibold block mb-1">Account Status</label>
                <select
                  value={selectedUser.status}
                  onChange={(e) => setSelectedUser({ ...selectedUser, status: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                >
                  <option value="active">Active</option>
                  <option value="suspended">Suspended</option>
                </select>
              </div>
              <button type="submit" disabled={formLoading} className="w-full py-2.5 bg-blue-600 text-white rounded-xl text-xs font-semibold shadow-md">
                {formLoading ? 'Saving...' : 'Save Changes'}
              </button>
            </form>
          ) : (
            <p className="text-xs text-slate-400">Select a user to edit details.</p>
          )}
        </div>
      </div>
    </div>
  );
}