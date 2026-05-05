import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './auth/AuthContext.jsx';
import SidebarLayout from './layouts/SidebarLayout.jsx';

import Login from './pages/Auth/Login.jsx';
import Register from './pages/Auth/Register.jsx';
import Dashboard from './pages/Dashboard.jsx';
import AppliedJobs from './pages/AppliedJobs.jsx';
import JobAnalysis from './pages/JobAnalysis.jsx';
import Suggestions from './pages/Suggestions.jsx';
import CvTemplates from './pages/CvTemplates.jsx';
import Profile from './pages/Profile.jsx';

import RbProfile from './pages/ResumeBuilder/Profile.jsx';
import RbTemplate from './pages/ResumeBuilder/Template.jsx';
import RbGenerate from './pages/ResumeBuilder/Generate.jsx';
import RbLibrary from './pages/ResumeBuilder/Library.jsx';
import RbEdit from './pages/ResumeBuilder/EditResume.jsx';

import AdminDashboard from './pages/Admin/Dashboard.jsx';
import AdminAiRules from './pages/Admin/AiRules.jsx';

function Private({ children, admin = false }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="p-10 text-slate-500">Loading…</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (admin && user.role !== 'admin') return <Navigate to="/dashboard" replace />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      <Route element={<Private><SidebarLayout /></Private>}>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/applied-jobs" element={<AppliedJobs />} />
        <Route path="/job-analysis" element={<JobAnalysis />} />
        <Route path="/suggestions" element={<Suggestions />} />
        <Route path="/cv-templates" element={<CvTemplates />} />
        <Route path="/profile" element={<Profile />} />

        <Route path="/resume-builder/profile" element={<RbProfile />} />
        <Route path="/resume-builder/template" element={<RbTemplate />} />
        <Route path="/resume-builder/generate" element={<RbGenerate />} />
        <Route path="/resume-builder/library" element={<RbLibrary />} />
        <Route path="/resume-builder/edit/:id" element={<RbEdit />} />
      </Route>

      <Route element={<Private admin><SidebarLayout /></Private>}>
        <Route path="/admin/dashboard" element={<AdminDashboard />} />
        <Route path="/admin/ai-rules" element={<AdminAiRules />} />
      </Route>

      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
