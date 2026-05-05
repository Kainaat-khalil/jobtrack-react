import { useEffect, useState } from 'react';
import api from '../lib/api.js';

export default function CvTemplates() {
  const [cvs, setCvs] = useState([]);
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState('');
  const [file, setFile] = useState(null);

  const load = () => api.get('/cvs').then((r) => setCvs(r.data.cvs || []));
  useEffect(() => { load(); }, []);

  const upload = async (e) => {
    e.preventDefault(); if (!file) return;
    setBusy(true);
    try {
      const fd = new FormData(); fd.append('file', file); if (name) fd.append('name', name);
      await api.post('/cvs', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      setName(''); setFile(null); e.target.reset(); load();
    } finally { setBusy(false); }
  };

  const setDefault = async (id) => { await api.patch(`/cvs/${id}/default`); load(); };
  const remove = async (id) => { if (!confirm('Delete this CV?')) return; await api.delete(`/cvs/${id}`); load(); };

  return (
    <div className="space-y-6 max-w-4xl">
      <h1 className="text-2xl font-bold">CV Templates</h1>
      <form onSubmit={upload} className="card space-y-3">
        <input className="input" placeholder="Display name (optional)" value={name} onChange={(e) => setName(e.target.value)} />
        <input className="input" type="file" required accept=".pdf,.txt,.doc,.docx" onChange={(e) => setFile(e.target.files?.[0] || null)} />
        <button className="btn-primary" disabled={busy}>{busy ? 'Uploading…' : 'Upload CV'}</button>
      </form>

      <div className="card">
        <table className="w-full text-sm">
          <thead><tr className="text-left text-slate-500 border-b"><th className="py-2">Name</th><th>Default</th><th>Uploaded</th><th></th></tr></thead>
          <tbody>
            {cvs.length === 0 ? <tr><td colSpan="4" className="py-6 text-center text-slate-400">No CVs.</td></tr>
              : cvs.map((c) => (
                <tr key={c.id} className="border-b last:border-0">
                  <td className="py-2">{c.name || `CV #${c.id}`}</td>
                  <td>{c.isDefault ? <span className="text-green-700">★</span> : <button className="text-xs text-slate-500 hover:text-brand-600" onClick={() => setDefault(c.id)}>set default</button>}</td>
                  <td>{new Date(c.createdAt).toLocaleDateString()}</td>
                  <td className="text-right"><button className="text-xs text-red-600 hover:underline" onClick={() => remove(c.id)}>Delete</button></td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
