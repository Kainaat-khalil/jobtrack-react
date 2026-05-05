import { useEffect, useState } from 'react';
import api from '../../lib/api.js';

export default function AdminAiRules() {
  const [rules, setRules] = useState([]);
  const [form, setForm] = useState({ title: '', description: '', ruleText: '', category: '' });

  const load = () => api.get('/admin/ai-rules').then((r) => setRules(r.data.rules || []));
  useEffect(() => { load(); }, []);

  const submit = async (e) => {
    e.preventDefault();
    await api.post('/admin/ai-rules', form);
    setForm({ title: '', description: '', ruleText: '', category: '' });
    load();
  };
  const toggle = async (id) => { await api.patch(`/admin/ai-rules/${id}/toggle`); load(); };
  const remove = async (id) => { if (!confirm('Delete?')) return; await api.delete(`/admin/ai-rules/${id}`); load(); };

  return (
    <div className="space-y-6 max-w-4xl">
      <h1 className="text-2xl font-bold">AI CV Rules</h1>
      <form onSubmit={submit} className="card space-y-3">
        <input required className="input" placeholder="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        <input className="input" placeholder="Category (optional)" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
        <textarea rows={2} className="input" placeholder="Description (optional)" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        <textarea required rows={4} className="input" placeholder="Rule text (will be injected into AI prompts)" value={form.ruleText} onChange={(e) => setForm({ ...form, ruleText: e.target.value })} />
        <button className="btn-primary">Add rule</button>
      </form>

      <div className="space-y-3">
        {rules.map((r) => (
          <div key={r.id} className="card">
            <div className="flex items-start justify-between">
              <div>
                <div className="font-semibold">{r.title} <span className="text-xs text-slate-500">({r.category || 'general'})</span></div>
                {r.description && <div className="text-sm text-slate-600">{r.description}</div>}
                <pre className="text-xs bg-slate-100 p-2 rounded mt-2 whitespace-pre-wrap">{r.ruleText}</pre>
              </div>
              <div className="flex gap-2">
                <button className="btn-secondary text-xs" onClick={() => toggle(r.id)}>{r.active ? 'Disable' : 'Enable'}</button>
                <button className="btn-danger text-xs" onClick={() => remove(r.id)}>Delete</button>
              </div>
            </div>
          </div>
        ))}
        {rules.length === 0 && <div className="text-slate-400 text-sm">No rules.</div>}
      </div>
    </div>
  );
}
