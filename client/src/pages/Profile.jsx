import { useState } from 'react';
import api from '../lib/api.js';
import { useAuth } from '../auth/AuthContext.jsx';

export default function Profile() {
  const { user, setUser, logout } = useAuth();
  const [form, setForm] = useState({ name: user?.name || '', email: user?.email || '' });
  const [pw, setPw] = useState({ current_password: '', password: '' });
  const [msg, setMsg] = useState('');

  const updateProfile = async (e) => {
    e.preventDefault();
    const { data } = await api.patch('/profile', form);
    setUser(data.user); setMsg('Profile updated');
  };
  const updatePassword = async (e) => {
    e.preventDefault();
    await api.put('/profile/password', pw);
    setPw({ current_password: '', password: '' }); setMsg('Password updated');
  };
  const deleteAccount = async () => {
    if (!confirm('Delete your account permanently?')) return;
    await api.delete('/profile'); await logout(); location.href = '/login';
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <h1 className="text-2xl font-bold">Profile</h1>
      {msg && <div className="bg-green-50 text-green-700 p-3 rounded text-sm">{msg}</div>}

      <form onSubmit={updateProfile} className="card space-y-3">
        <h2 className="font-semibold">Account</h2>
        <input className="input" placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <input className="input" type="email" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <button className="btn-primary">Save</button>
      </form>

      <form onSubmit={updatePassword} className="card space-y-3">
        <h2 className="font-semibold">Change password</h2>
        <input className="input" type="password" placeholder="Current password" value={pw.current_password} onChange={(e) => setPw({ ...pw, current_password: e.target.value })} />
        <input className="input" type="password" placeholder="New password (min 8)" minLength={8} value={pw.password} onChange={(e) => setPw({ ...pw, password: e.target.value })} />
        <button className="btn-primary">Update password</button>
      </form>

      <div className="card border-red-200">
        <h2 className="font-semibold text-red-700">Danger zone</h2>
        <p className="text-sm text-slate-600 mb-3">Delete your account and all related data.</p>
        <button className="btn-danger" onClick={deleteAccount}>Delete account</button>
      </div>
    </div>
  );
}
