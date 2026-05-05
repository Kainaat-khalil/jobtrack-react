import { useEffect, useState } from 'react';
import api from '../../lib/api.js';

export default function RbTemplate() {
  const [templates, setTemplates] = useState([]);
  useEffect(() => { api.get('/resume/templates').then((r) => setTemplates(r.data.templates || [])); }, []);

  return (
    <div className="space-y-6 max-w-4xl">
      <h1 className="text-2xl font-bold">Choose a template</h1>
      <p className="text-slate-600 text-sm">Templates are seeded by an admin. Selection is wired into the next-generation flow.</p>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {templates.length === 0 ? (
          <div className="text-slate-400 col-span-3 card text-center">No templates yet — admins add them.</div>
        ) : templates.map((t) => (
          <div key={t.id} className="card">
            <div className="font-semibold">{t.name}</div>
            <div className="text-xs text-slate-500 mb-2">{t.layoutKey}</div>
            <p className="text-sm text-slate-600">{t.description}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
