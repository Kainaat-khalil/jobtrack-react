import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';

const userLinks = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/applied-jobs', label: 'Applied Jobs' },
  { to: '/job-analysis', label: 'Job Analysis' },
  { to: '/cv-templates', label: 'CV Templates' },
  { to: '/resume-builder/profile', label: 'Resume Builder' },
  { to: '/suggestions', label: 'Suggestions' },
  { to: '/profile', label: 'Profile' },
];
const adminLinks = [
  { to: '/admin/dashboard', label: 'Admin Dashboard' },
  { to: '/admin/ai-rules', label: 'AI Rules' },
];

export default function SidebarLayout() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  return (
    <div className="min-h-screen flex">
      <aside className="w-60 bg-slate-900 text-slate-100 flex flex-col">
        <div className="px-5 py-5 border-b border-slate-800 flex items-center gap-2">
          <div className="w-8 h-8 bg-brand-600 rounded text-center text-white font-bold leading-8">JT</div>
          <span className="font-semibold">JobTracker</span>
        </div>
        <nav className="flex-1 p-3 space-y-1 text-sm">
          {userLinks.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              className={({ isActive }) =>
                `block px-3 py-2 rounded-md ${isActive ? 'bg-brand-600 text-white' : 'text-slate-300 hover:bg-slate-800'}`
              }
            >
              {l.label}
            </NavLink>
          ))}
          {user?.role === 'admin' && (
            <>
              <div className="pt-4 pb-1 px-3 text-xs uppercase tracking-wide text-slate-500">Admin</div>
              {adminLinks.map((l) => (
                <NavLink
                  key={l.to}
                  to={l.to}
                  className={({ isActive }) =>
                    `block px-3 py-2 rounded-md ${isActive ? 'bg-brand-600 text-white' : 'text-slate-300 hover:bg-slate-800'}`
                  }
                >
                  {l.label}
                </NavLink>
              ))}
            </>
          )}
        </nav>
        <div className="p-3 border-t border-slate-800 text-sm">
          <div className="px-3 py-2 text-slate-400">{user?.name}</div>
          <button
            onClick={async () => { await logout(); nav('/login'); }}
            className="w-full text-left px-3 py-2 rounded-md text-slate-300 hover:bg-slate-800"
          >Log out</button>
        </div>
      </aside>
      <main className="flex-1 p-8 overflow-y-auto bg-slate-50"><Outlet /></main>
    </div>
  );
}
