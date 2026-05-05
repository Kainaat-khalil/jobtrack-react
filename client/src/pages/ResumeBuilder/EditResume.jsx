import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import api from '../../lib/api.js';

export default function RbEdit() {
  const { id } = useParams();
  const [gen, setGen] = useState(null);
  const [json, setJson] = useState('');
  const [msg, setMsg] = useState('');

  useEffect(() => {
    api.get('/resume/library').then((r) => {
      const found = (r.data.generations || []).find((g) => String(g.id) === id);
      setGen(found || null);
      if (found) setJson(JSON.stringify(found.generatedJson || {}, null, 2));
    });
  }, [id]);

  const save = async () => {
    try {
      const parsed = JSON.parse(json);
      await api.patch(`/resume/${id}`, { generatedJson: parsed });
      setMsg('Saved.');
    } catch (e) { setMsg('Invalid JSON: ' + e.message); }
  };

  if (!gen) return <div className="text-slate-500">Loading…</div>;

  return (
    <div className="space-y-4 max-w-3xl">
      <h1 className="text-2xl font-bold">Edit Resume #{gen.id}</h1>
      <div className="text-sm text-slate-600">{gen.jobTitle} @ {gen.companyName} · {gen.status}</div>
      <textarea rows={20} className="input font-mono text-xs" value={json} onChange={(e) => setJson(e.target.value)} />
      <div className="flex gap-3">
        <button className="btn-primary" onClick={save}>Save</button>
        {gen.pdfPath && <a className="btn-secondary" href={`/api/resume/${gen.id}/download`}>Download PDF</a>}
      </div>
      {msg && <div className="text-sm">{msg}</div>}
    </div>
  );
}
