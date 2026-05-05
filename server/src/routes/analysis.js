import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import pdfParse from 'pdf-parse';
import { prisma } from '../prisma.js';
import { requireAuth } from '../middleware/auth.js';
import { analyzeRawMatch, tailorCv } from '../services/jobAnalysis.js';

const router = Router();
router.use(requireAuth);

const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(process.cwd(), 'server', 'uploads');
fs.mkdirSync(path.join(UPLOAD_DIR, 'cvs'), { recursive: true });
const upload = multer({ dest: path.join(UPLOAD_DIR, 'cvs'), limits: { fileSize: 2 * 1024 * 1024 } });

router.get('/cvs', async (req, res, next) => {
  try {
    const cvs = await prisma.cV.findMany({ where: { OR: [{ userId: req.user.id }, { userId: null }] } });
    res.json({ cvs });
  } catch (e) { next(e); }
});

router.post('/analyze', upload.single('cv_file'), async (req, res, next) => {
  try {
    const { job_description, cv_id, cv_content, cv_name } = req.body;
    if (!job_description || job_description.length < 50) {
      return res.status(422).json({ error: 'job_description must be ≥ 50 chars' });
    }
    let cvContent = '';
    let newCv = null;

    if (cv_content) {
      cvContent = cv_content;
    } else if (req.file) {
      const ext = path.extname(req.file.originalname).toLowerCase();
      if (ext === '.txt') {
        cvContent = fs.readFileSync(req.file.path, 'utf8');
      } else if (ext === '.pdf') {
        const parsed = await pdfParse(fs.readFileSync(req.file.path));
        cvContent = parsed.text;
      } else {
        cvContent = fs.readFileSync(req.file.path, 'utf8');
      }
      const stop = new Set(['and', 'the', 'in', 'of', 'for', 'with', 'a', 'to', 'work', 'experience', 'years']);
      const words = cvContent.toLowerCase().match(/[a-z]{4,}/g) || [];
      const keywords = Array.from(new Set(words.filter((w) => !stop.has(w)))).slice(0, 20);
      newCv = await prisma.cV.create({
        data: {
          userId: req.user.id,
          name: cv_name || req.file.originalname,
          filePath: path.relative(process.cwd(), req.file.path),
          extractedText: cvContent.slice(0, 5000),
          cvFullText: cvContent,
          extractedKeywords: keywords,
        },
      });
    } else if (cv_id) {
      const cv = await prisma.cV.findUnique({ where: { id: parseInt(cv_id, 10) } });
      if (!cv) return res.status(404).json({ error: 'CV not found' });
      cvContent = cv.cvFullText || cv.extractedText || `${cv.name || ''}\n${(cv.extractedKeywords || []).join(', ')}`;
    }

    if (!cvContent) return res.status(422).json({ error: 'No CV content found' });

    const result = await analyzeRawMatch(job_description, cvContent);
    if (newCv) result.new_cv = newCv;
    res.json(result);
  } catch (e) { next(e); }
});

router.post('/tailor', async (req, res, next) => {
  try {
    const { job_description, cv_id } = req.body;
    if (!job_description || !cv_id) return res.status(422).json({ error: 'job_description and cv_id required' });
    const cv = await prisma.cV.findUnique({ where: { id: parseInt(cv_id, 10) } });
    if (!cv) return res.status(404).json({ error: 'CV not found' });
    const cvContent = cv.cvFullText || cv.extractedText || cv.name || '';
    const html = await tailorCv(job_description, cvContent);
    res.json({ success: true, html });
  } catch (e) { next(e); }
});

export default router;
