import { Router } from 'express';
import multer from 'multer';
import fs from 'fs';
import path from 'path';
import pdfParse from 'pdf-parse';
import { prisma } from '../prisma.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(process.cwd(), 'server', 'uploads');
fs.mkdirSync(path.join(UPLOAD_DIR, 'cvs'), { recursive: true });
const upload = multer({ dest: path.join(UPLOAD_DIR, 'cvs'), limits: { fileSize: 5 * 1024 * 1024 } });

router.get('/', async (req, res, next) => {
  try {
    const cvs = await prisma.cV.findMany({
      where: { OR: [{ userId: req.user.id }, { userId: null }] },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ cvs });
  } catch (e) { next(e); }
});

router.post('/', upload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) return res.status(422).json({ error: 'file required' });
    const ext = path.extname(req.file.originalname).toLowerCase();
    let text = '';
    if (ext === '.pdf') text = (await pdfParse(fs.readFileSync(req.file.path))).text;
    else if (ext === '.txt') text = fs.readFileSync(req.file.path, 'utf8');

    const cv = await prisma.cV.create({
      data: {
        userId: req.user.id,
        name: req.body.name || req.file.originalname,
        filePath: path.relative(process.cwd(), req.file.path),
        extractedText: text.slice(0, 5000),
        cvFullText: text,
        extractedKeywords: Array.from(new Set((text.toLowerCase().match(/[a-z]{4,}/g) || []).slice(0, 50))),
      },
    });
    res.status(201).json({ cv });
  } catch (e) { next(e); }
});

router.patch('/:id/default', async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    const cv = await prisma.cV.findUnique({ where: { id } });
    if (!cv || (cv.userId !== req.user.id && cv.userId !== null)) return res.status(403).json({ error: 'Forbidden' });
    await prisma.cV.updateMany({ where: { userId: req.user.id }, data: { isDefault: false } });
    const updated = await prisma.cV.update({ where: { id }, data: { isDefault: true } });
    res.json({ cv: updated });
  } catch (e) { next(e); }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    const cv = await prisma.cV.findUnique({ where: { id } });
    if (!cv || cv.userId !== req.user.id) return res.status(403).json({ error: 'Forbidden' });
    if (cv.filePath && fs.existsSync(cv.filePath)) {
      try { fs.unlinkSync(cv.filePath); } catch {}
    }
    await prisma.cV.delete({ where: { id } });
    res.json({ ok: true });
  } catch (e) { next(e); }
});

export default router;
