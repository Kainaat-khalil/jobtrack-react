import { useEffect, useState } from 'react';
import api from '../lib/api.js';

const statuses = ['generated', 'applied', 'interview', 'offered', 'rejected', 'withdrawn'];

export default function AppliedJobs() {
  const [data, setData] = useState({ generations: [], stats: { total: 0, high_score: 0, this_week: 0 }, filters: {} });
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');

  const load = async () => {
    const { data } = await api.get('/jobs/applied', { params: { search: search || undefined, status: status || undefined } });
    setData(data);
  };

  useEffect(() => { load(); /* eslint-disable-next-line */ }, [status]);

  const updateStatus = async (id, application_status) => {
    await api.patch(`/jobs/applied/${id}/status`, { application_status });
    load();
  };

  return (
    <div className="space-y-6 max-w-6xl">
      <h1 className="text-2xl font-bold">Applied Jobs</h1>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="card"><div className="text-slate-500 text-sm">Total generated</div><div className="text-3xl font-bold">{data.stats.total}</div></div>
        <div className="card"><div className="text-slate-500 text-sm">Best ATS score</div><div className="text-3xl font-bold">{data.stats.high_score}%</div></div>
        <div className="card"><div className="text-slate-500 text-sm">This week</div><div className="text-3xl font-bold">{data.stats.this_week}</div></div>
      </div>

      <div className="card">
        <form onSubmit={(e) => { e.preventDefault(); load(); }} className="flex gap-3 mb-4">
          <input className="input max-w-sm" placeholder="Search title or company…" value={search} onChange={(e) => setSearch(e.target.value)} />
          <select className="input max-w-[180px]" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All statuses</option>
            {statuses.map((s) => <option key={s}>{s}</option>)}
          </select>
          <button className="btn-secondary">Filter</button>
        </form>

        <table className="w-full text-sm">
          <thead><tr className="text-left text-slate-500 border-b">
            <th className="py-2">Job</th><th>Company</th><th>ATS</th><th>Status</th><th></th>
          </tr></thead>
          <tbody>
            {data.generations.length === 0 ? (
              <tr><td colSpan="5" className="py-6 text-center text-slate-400">No generated resumes yet.</td></tr>
            ) : data.generations.map((g) => (
              <tr key={g.id} className="border-b last:border-0">
                <td className="py-2">{g.jobTitle || '—'}</td>
                <td>{g.companyName || '—'}</td>
                <td>{g.atsMatchScore != null ? `${g.atsMatchScore}%` : '—'}</td>
                <td>
                  <select className="input text-xs max-w-[140px]" value={g.applicationStatus} onChange={(e) => updateStatus(g.id, e.target.value)}>
                    {statuses.map((s) => <option key={s}>{s}</option>)}
                  </select>
                </td>
                <td><a className="text-brand-600 hover:underline" href={`/api/resume/${g.id}/download`}>Download</a></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
