import { useEffect, useState } from 'react';
import api from '../lib/api.js';

export default function Suggestions() {
  const [list, setList] = useState([]);
  const [form, setForm] = useState({ title: '', description: '', category: 'other' });
  const [busy, setBusy] = useState(false);

  const load = () => api.get('/suggestions').then((r) => setList(r.data.suggestions || []));
  useEffect(() => { load(); }, []);

  const submit = async (e) => {
    e.preventDefault(); setBusy(true);
    try { await api.post('/suggestions', form); setForm({ title: '', description: '', category: 'other' }); load(); }
    finally { setBusy(false); }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <h1 className="text-2xl font-bold">Suggestions</h1>
      <form onSubmit={submit} className="card space-y-3">
        <input required className="input" placeholder="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        <textarea required minLength={10} rows={4} className="input" placeholder="Describe what you'd like to see…" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        <select className="input max-w-[200px]" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
          {['formatting', 'content', 'keywords', 'tone', 'structure', 'other'].map((c) => <option key={c}>{c}</option>)}
        </select>
        <button className="btn-primary" disabled={busy}>{busy ? 'Sending…' : 'Submit'}</button>
      </form>

      <div className="space-y-3">
        {list.map((s) => (
          <div key={s.id} className="card">
            <div className="flex items-start justify-between">
              <div>
                <div className="font-semibold">{s.title}</div>
                <div className="text-xs text-slate-500">{s.category} · {new Date(s.createdAt).toLocaleDateString()}</div>
              </div>
              <span className="text-xs px-2 py-0.5 rounded bg-slate-100">{s.status}</span>
            </div>
            <p className="text-sm mt-2 whitespace-pre-wrap">{s.description}</p>
            {s.adminReply && <div className="mt-3 bg-brand-50 p-3 rounded text-sm"><b>Admin:</b> {s.adminReply}</div>}
          </div>
        ))}
        {list.length === 0 && <div className="text-slate-400 text-sm">No suggestions yet.</div>}
      </div>
    </div>
  );
}
