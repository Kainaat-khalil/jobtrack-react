import { useEffect, useState } from 'react';
import api from '../lib/api.js';

export default function JobAnalysis() {
  const [cvs, setCvs] = useState([]);
  const [form, setForm] = useState({ job_description: '', cv_id: '' });
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => { api.get('/analysis/cvs').then((r) => setCvs(r.data.cvs || [])); }, []);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError(''); setResult(null);
    try {
      const fd = new FormData();
      fd.append('job_description', form.job_description);
      if (form.cv_id) fd.append('cv_id', form.cv_id);
      if (file) {
        fd.append('cv_file', file);
        fd.append('cv_name', file.name);
      }
      const { data } = await api.post('/analysis/analyze', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      setResult(data);
    } catch (e) { setError(e.response?.data?.error || 'Analysis failed'); }
    finally { setBusy(false); }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <h1 className="text-2xl font-bold">Job Analysis</h1>
      <p className="text-slate-600">Paste a job description and pick (or upload) a CV. We score the match and call out missing keywords.</p>

      <form onSubmit={submit} className="card space-y-3">
        {error && <div className="bg-red-50 text-red-700 p-3 rounded">{error}</div>}
        <div>
          <label className="label">Job description</label>
          <textarea required minLength={50} rows={8} className="input" value={form.job_description} onChange={(e) => setForm({ ...form, job_description: e.target.value })} />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="label">Existing CV</label>
            <select className="input" value={form.cv_id} onChange={(e) => setForm({ ...form, cv_id: e.target.value })}>
              <option value="">— select —</option>
              {cvs.map((c) => <option key={c.id} value={c.id}>{c.name || `CV #${c.id}`}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Or upload (.pdf / .txt, max 2 MB)</label>
            <input className="input" type="file" accept=".pdf,.txt,.doc,.docx" onChange={(e) => setFile(e.target.files?.[0] || null)} />
          </div>
        </div>
        <button className="btn-primary" disabled={busy}>{busy ? 'Analyzing…' : 'Analyze'}</button>
      </form>

      {result && (
        <div className="card space-y-3">
          <div className="text-3xl font-bold">{result.score}% match</div>
          {result.matched_keywords?.length > 0 && (
            <div><div className="font-semibold">Matched keywords</div>
              <div className="flex flex-wrap gap-1.5 mt-1">{result.matched_keywords.map((k) => <span key={k} className="bg-green-100 text-green-800 text-xs px-2 py-0.5 rounded">{k}</span>)}</div></div>
          )}
          {result.missing_keywords?.length > 0 && (
            <div><div className="font-semibold">Missing keywords</div>
              <div className="flex flex-wrap gap-1.5 mt-1">{result.missing_keywords.map((k) => <span key={k} className="bg-red-100 text-red-800 text-xs px-2 py-0.5 rounded">{k}</span>)}</div></div>
          )}
          {result.recommendations?.length > 0 && (
            <div><div className="font-semibold">Recommendations</div>
              <ul className="list-disc pl-5 text-sm">{result.recommendations.map((r, i) => <li key={i}>{r}</li>)}</ul></div>
          )}
        </div>
      )}
    </div>
  );
}
