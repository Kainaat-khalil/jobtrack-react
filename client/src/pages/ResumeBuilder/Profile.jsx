import { useEffect, useState } from 'react';
import api from '../../lib/api.js';

export default function RbProfile() {
  const [profile, setProfile] = useState({ fullName: '', headline: '', summary: '', phone: '', location: '', skills: [] });
  const [skillsInput, setSkillsInput] = useState('');
  const [msg, setMsg] = useState('');

  useEffect(() => {
    api.get('/profile/details').then((r) => {
      if (r.data.profile) {
        setProfile(r.data.profile);
        setSkillsInput((r.data.profile.skills || []).join(', '));
      }
    });
  }, []);

  const save = async (e) => {
    e.preventDefault();
    const skills = skillsInput.split(',').map((s) => s.trim()).filter(Boolean);
    const { data } = await api.put('/profile/details', { ...profile, skills });
    setProfile(data.profile); setMsg('Saved');
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <h1 className="text-2xl font-bold">Resume Builder · Profile</h1>
      <p className="text-slate-600 text-sm">This is the source of truth used to generate AI-tailored resumes.</p>
      {msg && <div className="bg-green-50 text-green-700 p-2 rounded text-sm">{msg}</div>}
      <form onSubmit={save} className="card space-y-3">
        <input className="input" placeholder="Full name" value={profile.fullName || ''} onChange={(e) => setProfile({ ...profile, fullName: e.target.value })} />
        <input className="input" placeholder="Headline (e.g. Senior Frontend Engineer)" value={profile.headline || ''} onChange={(e) => setProfile({ ...profile, headline: e.target.value })} />
        <textarea rows={4} className="input" placeholder="Summary / about" value={profile.summary || ''} onChange={(e) => setProfile({ ...profile, summary: e.target.value })} />
        <div className="grid grid-cols-2 gap-3">
          <input className="input" placeholder="Phone" value={profile.phone || ''} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} />
          <input className="input" placeholder="Location" value={profile.location || ''} onChange={(e) => setProfile({ ...profile, location: e.target.value })} />
        </div>
        <input className="input" placeholder="Skills (comma-separated)" value={skillsInput} onChange={(e) => setSkillsInput(e.target.value)} />
        <button className="btn-primary">Save profile</button>
      </form>
      <p className="text-xs text-slate-500">Experience, education, and links: structured editor coming. For now POST to /api/profile/details with JSON arrays.</p>
    </div>
  );
}
