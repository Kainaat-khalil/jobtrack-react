import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { config, isProd } from './config.js';
import authRoutes from './routes/auth.js';
import jobsRoutes from './routes/jobs.js';
import analysisRoutes from './routes/analysis.js';
import suggestionsRoutes from './routes/suggestions.js';
import profileRoutes from './routes/profile.js';
import cvsRoutes from './routes/cvs.js';
import resumeRoutes from './routes/resume.js';
import adminRoutes from './routes/admin.js';
import { notFound, errorHandler } from './middleware/error.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(
  cors({
    origin: config.clientOrigin === '*' ? true : config.clientOrigin.split(',').map((s) => s.trim()),
    credentials: true,
  })
);

app.get('/api/health', (_req, res) => res.json({ ok: true, env: config.nodeEnv }));

app.use('/api/auth', authRoutes);
app.use('/api/jobs', jobsRoutes);
app.use('/api/analysis', analysisRoutes);
app.use('/api/suggestions', suggestionsRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/cvs', cvsRoutes);
app.use('/api/resume', resumeRoutes);
app.use('/api/admin', adminRoutes);

// Serve uploaded files (PDFs, CVs)
const uploadsDir = process.env.UPLOAD_DIR || path.join(process.cwd(), 'server', 'uploads');
app.use('/uploads', express.static(uploadsDir));

// In production, serve the built React SPA from /client/dist
if (isProd) {
  const clientDist = path.resolve(__dirname, '../../client/dist');
  app.use(express.static(clientDist));
  app.get(/^(?!\/api\/|\/uploads\/).*/, (_req, res) => {
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

app.use('/api', notFound);
app.use(errorHandler);

app.listen(config.port, () => {
  console.log(`[server] listening on :${config.port} (${config.nodeEnv})`);
});
