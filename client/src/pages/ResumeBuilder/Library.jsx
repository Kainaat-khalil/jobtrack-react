import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../lib/api.js';

export default function RbLibrary() {
  const [list, setList] = useState([]);
  const load = () => api.get('/resume/library').then((r) => setList(r.data.generations || []));
  useEffect(() => { load(); }, []);
  const remove = async (id) => { if (!confirm('Delete this resume?')) return; await api.delete(`/resume/${id}`); load(); };

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Resume Library</h1>
        <Link to="/resume-builder/generate" className="btn-primary">+ Generate new</Link>
      </div>
      <div className="card">
        <table className="w-full text-sm">
          <thead><tr className="text-left text-slate-500 border-b"><th className="py-2">Job</th><th>Company</th><th>Status</th><th>Created</th><th></th></tr></thead>
          <tbody>
            {list.length === 0 ? <tr><td colSpan="5" className="py-6 text-center text-slate-400">Nothing yet.</td></tr>
              : list.map((g) => (
                <tr key={g.id} className="border-b last:border-0">
                  <td className="py-2">{g.jobTitle || '—'}</td>
                  <td>{g.companyName || '—'}</td>
                  <td>{g.status}</td>
                  <td>{new Date(g.createdAt).toLocaleDateString()}</td>
                  <td className="space-x-3 text-right">
                    <Link to={`/resume-builder/edit/${g.id}`} className="text-brand-600 hover:underline">Edit</Link>
                    {g.pdfPath && <a className="text-brand-600 hover:underline" href={`/api/resume/${g.id}/download`}>Download</a>}
                    <button className="text-red-600 hover:underline" onClick={() => remove(g.id)}>Delete</button>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
