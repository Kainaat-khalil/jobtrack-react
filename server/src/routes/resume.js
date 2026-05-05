// Port of ResumeBuilderController — generation, library, download, edit, delete.
// PDF rendering uses pdfkit (DOCX is left as a TODO — wire up `docx` lib).

import { Router } from 'express';
import fs from 'fs';
import path from 'path';
import { prisma } from '../prisma.js';
import { requireAuth } from '../middleware/auth.js';
import { generateResumeJson, renderResumePdf, resumeOutputPath } from '../services/resumeGeneration.js';

const router = Router();
router.use(requireAuth);

router.get('/library', async (req, res, next) => {
  try {
    const generations = await prisma.resumeGeneration.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ generations });
  } catch (e) { next(e); }
});

router.get('/templates', async (_req, res, next) => {
  try {
    const templates = await prisma.resumeTemplate.findMany({ where: { active: true } });
    res.json({ templates });
  } catch (e) { next(e); }
});

router.post('/generate', async (req, res, next) => {
  try {
    const { jobTitle, companyName, jobDescription, jobUrl, resumeTemplateId, cvTemplateId } = req.body;

    let generation = await prisma.resumeGeneration.create({
      data: {
        userId: req.user.id,
        jobTitle: jobTitle || null,
        companyName: companyName || null,
        jobDescription: jobDescription || null,
        jobUrl: jobUrl || null,
        resumeTemplateId: resumeTemplateId || null,
        cvTemplateId: cvTemplateId || null,
        status: 'running',
      },
    });

    const profile = await prisma.userProfile.findUnique({ where: { userId: req.user.id } });

    try {
      const r = await generateResumeJson({ profile, jobDescription, jobTitle, companyName });
      const outPath = resumeOutputPath(generation.id);
      await renderResumePdf(r.data, outPath);

      generation = await prisma.resumeGeneration.update({
        where: { id: generation.id },
        data: {
          generatedJson: r.data,
          pdfPath: path.relative(process.cwd(), outPath),
          status: 'done',
        },
      });
    } catch (e) {
      generation = await prisma.resumeGeneration.update({
        where: { id: generation.id },
        data: { status: 'failed', errorMessage: e.message || String(e) },
      });
      return res.status(500).json({ error: 'Generation failed', generation });
    }

    res.status(201).json({ generation });
  } catch (e) { next(e); }
});

router.get('/:id/download', async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    const gen = await prisma.resumeGeneration.findUnique({ where: { id } });
    if (!gen || gen.userId !== req.user.id) return res.status(403).json({ error: 'Forbidden' });
    if (!gen.pdfPath || !fs.existsSync(gen.pdfPath)) return res.status(404).json({ error: 'PDF missing' });
    res.download(gen.pdfPath, `resume_${id}.pdf`);
  } catch (e) { next(e); }
});

router.patch('/:id', async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    const gen = await prisma.resumeGeneration.findUnique({ where: { id } });
    if (!gen || gen.userId !== req.user.id) return res.status(403).json({ error: 'Forbidden' });
    const updated = await prisma.resumeGeneration.update({
      where: { id },
      data: { generatedJson: req.body.generatedJson ?? gen.generatedJson },
    });
    res.json({ generation: updated });
  } catch (e) { next(e); }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    const gen = await prisma.resumeGeneration.findUnique({ where: { id } });
    if (!gen || gen.userId !== req.user.id) return res.status(403).json({ error: 'Forbidden' });
    if (gen.pdfPath && fs.existsSync(gen.pdfPath)) {
      try { fs.unlinkSync(gen.pdfPath); } catch {}
    }
    await prisma.resumeGeneration.delete({ where: { id } });
    res.json({ ok: true });
  } catch (e) { next(e); }
});

export default router;
