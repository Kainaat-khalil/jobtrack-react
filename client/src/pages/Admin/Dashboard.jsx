import { useEffect, useState } from 'react';
import api from '../../lib/api.js';

export default function AdminDashboard() {
  const [data, setData] = useState({ stats: { users: 0, jobs: 0, generations: 0, openSuggestions: 0 }, recentJobs: [] });
  useEffect(() => { api.get('/admin/dashboard').then((r) => setData(r.data)); }, []);

  return (
    <div className="space-y-6 max-w-6xl">
      <h1 className="text-2xl font-bold">Admin Dashboard</h1>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="card"><div className="text-slate-500 text-sm">Users</div><div className="text-3xl font-bold">{data.stats.users}</div></div>
        <div className="card"><div className="text-slate-500 text-sm">Job apps</div><div className="text-3xl font-bold">{data.stats.jobs}</div></div>
        <div className="card"><div className="text-slate-500 text-sm">Generations</div><div className="text-3xl font-bold">{data.stats.generations}</div></div>
        <div className="card"><div className="text-slate-500 text-sm">Open suggestions</div><div className="text-3xl font-bold">{data.stats.openSuggestions}</div></div>
      </div>

      <div className="card">
        <h2 className="font-semibold mb-3">Recent applications</h2>
        <table className="w-full text-sm">
          <thead><tr className="text-left text-slate-500 border-b"><th className="py-2">User</th><th>Job</th><th>Status</th><th>Score</th><th>Date</th></tr></thead>
          <tbody>
            {data.recentJobs.map((j) => (
              <tr key={j.id} className="border-b last:border-0">
                <td className="py-2">{j.user?.name}</td>
                <td>{j.jobTitle} @ {j.companyName}</td>
                <td>{j.status}</td>
                <td>{j.cvMatchScore ?? '—'}</td>
                <td>{new Date(j.createdAt).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
