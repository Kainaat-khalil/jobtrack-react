import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../lib/api.js';

export default function RbGenerate() {
  const nav = useNavigate();
  const [form, setForm] = useState({ jobTitle: '', companyName: '', jobDescription: '', jobUrl: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setError('');
    try {
      const { data } = await api.post('/resume/generate', form);
      nav(`/resume-builder/edit/${data.generation.id}`);
    } catch (e) { setError(e.response?.data?.error || 'Generation failed'); }
    finally { setBusy(false); }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <h1 className="text-2xl font-bold">Generate Resume</h1>
      <form onSubmit={submit} className="card space-y-3">
        {error && <div className="bg-red-50 text-red-700 p-3 rounded">{error}</div>}
        <input className="input" placeholder="Job title" value={form.jobTitle} onChange={(e) => setForm({ ...form, jobTitle: e.target.value })} />
        <input className="input" placeholder="Company" value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} />
        <input className="input" type="url" placeholder="Job URL (optional)" value={form.jobUrl} onChange={(e) => setForm({ ...form, jobUrl: e.target.value })} />
        <textarea className="input" rows={8} placeholder="Paste job description (recommended for accurate tailoring)…" value={form.jobDescription} onChange={(e) => setForm({ ...form, jobDescription: e.target.value })} />
        <button className="btn-primary" disabled={busy}>{busy ? 'Generating…' : 'Generate Resume'}</button>
      </form>
    </div>
  );
}
