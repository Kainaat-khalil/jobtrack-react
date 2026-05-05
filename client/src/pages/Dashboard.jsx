import { useEffect, useState } from 'react';
import api from '../lib/api.js';

const platforms = ['LinkedIn', 'Indeed', 'Glassdoor', 'Wellfound', 'Other'];

export default function Dashboard() {
  const [data, setData] = useState({ jobs: [], cvs: [], stats: { today: 0, week: 0 }, filters: {} });
  const [filters, setFilters] = useState({ status: '', platform: '', date: '' });
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ job_title: '', company_name: '', job_url: '', platform: '', notes: '', cv_id: '', job_description: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = async () => {
    const params = Object.fromEntries(Object.entries(filters).filter(([_, v]) => v));
    const { data } = await api.get('/jobs/dashboard', { params });
    setData(data);
  };

  useEffect(() => { load(); /* eslint-disable-next-line */ }, [filters.status, filters.platform, filters.date]);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      await api.post('/jobs', { ...form, cv_id: parseInt(form.cv_id, 10) });
      setShowForm(false);
      setForm({ job_title: '', company_name: '', job_url: '', platform: '', notes: '', cv_id: '', job_description: '' });
      load();
    } catch (e) { setError(e.response?.data?.error || 'Failed to add job'); }
    finally { setBusy(false); }
  };

  const statusColor = {
    pending: 'bg-yellow-100 text-yellow-800',
    valid: 'bg-green-100 text-green-800',
    invalid: 'bg-red-100 text-red-800',
    needs_revision: 'bg-orange-100 text-orange-800',
  };

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <button className="btn-primary" onClick={() => setShowForm((s) => !s)}>{showForm ? 'Cancel' : '+ New application'}</button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="card"><div className="text-slate-500 text-sm">Today</div><div className="text-3xl font-bold">{data.stats.today}</div></div>
        <div className="card"><div className="text-slate-500 text-sm">This week</div><div className="text-3xl font-bold">{data.stats.week}</div></div>
        <div className="card"><div className="text-slate-500 text-sm">Total tracked</div><div className="text-3xl font-bold">{data.jobs.length}</div></div>
      </div>

      {showForm && (
        <form onSubmit={submit} className="card space-y-3">
          {error && <div className="text-red-700 bg-red-50 p-3 rounded">{error}</div>}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div><label className="label">Job title</label><input className="input" required value={form.job_title} onChange={(e) => setForm({ ...form, job_title: e.target.value })} /></div>
            <div><label className="label">Company</label><input className="input" required value={form.company_name} onChange={(e) => setForm({ ...form, company_name: e.target.value })} /></div>
            <div className="md:col-span-2"><label className="label">Job URL</label><input className="input" type="url" required value={form.job_url} onChange={(e) => setForm({ ...form, job_url: e.target.value })} /></div>
            <div><label className="label">Platform</label>
              <select className="input" required value={form.platform} onChange={(e) => setForm({ ...form, platform: e.target.value })}>
                <option value="">—</option>{platforms.map((p) => <option key={p}>{p}</option>)}
              </select></div>
            <div><label className="label">CV</label>
              <select className="input" required value={form.cv_id} onChange={(e) => setForm({ ...form, cv_id: e.target.value })}>
                <option value="">—</option>{data.cvs.map((c) => <option key={c.id} value={c.id}>{c.name || `CV #${c.id}`}</option>)}
              </select></div>
            <div className="md:col-span-2"><label className="label">Notes</label><textarea className="input" rows="2" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
            <div className="md:col-span-2"><label className="label">Job description (optional, helps AI scoring)</label><textarea className="input" rows="4" value={form.job_description} onChange={(e) => setForm({ ...form, job_description: e.target.value })} /></div>
          </div>
          <button className="btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save application'}</button>
        </form>
      )}

      <div className="card">
        <div className="flex flex-wrap gap-3 mb-4">
          <select className="input max-w-[180px]" value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })}>
            <option value="">All statuses</option>
            <option value="pending">Pending</option><option value="valid">Valid</option>
            <option value="invalid">Invalid</option><option value="needs_revision">Needs revision</option>
          </select>
          <select className="input max-w-[180px]" value={filters.platform} onChange={(e) => setFilters({ ...filters, platform: e.target.value })}>
            <option value="">All platforms</option>{platforms.map((p) => <option key={p}>{p}</option>)}
          </select>
          <input type="date" className="input max-w-[180px]" value={filters.date} onChange={(e) => setFilters({ ...filters, date: e.target.value })} />
        </div>

        <table className="w-full text-sm">
          <thead><tr className="text-left text-slate-500 border-b">
            <th className="py-2">Job</th><th>Company</th><th>Platform</th><th>Score</th><th>Status</th><th>Date</th>
          </tr></thead>
          <tbody>
            {data.jobs.length === 0 ? (
              <tr><td colSpan="6" className="py-6 text-center text-slate-400">No applications yet.</td></tr>
            ) : data.jobs.map((j) => (
              <tr key={j.id} className="border-b last:border-0">
                <td className="py-2"><a href={j.jobUrl} target="_blank" rel="noreferrer" className="text-brand-600 hover:underline">{j.jobTitle}</a></td>
                <td>{j.companyName}</td>
                <td>{j.platform}</td>
                <td>{j.cvMatchScore != null ? `${j.cvMatchScore}%` : '—'}</td>
                <td><span className={`px-2 py-0.5 rounded text-xs font-medium ${statusColor[j.status] || 'bg-slate-100 text-slate-700'}`}>{j.status}</span></td>
                <td>{j.appliedDate ? new Date(j.appliedDate).toLocaleDateString() : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
