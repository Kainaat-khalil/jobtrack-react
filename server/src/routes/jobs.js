// Port of JobApplicationController — index, store, extractDetails,
// appliedJobs, updateApplicationStatus.

import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../prisma.js';
import { requireAuth } from '../middleware/auth.js';
import {
  fetchJobDescription,
  extractJobDetails,
  calculateMatchScore,
} from '../services/jobAnalysis.js';

const router = Router();

router.use(requireAuth);

// Dashboard data: jobs + applied generations + stats
router.get('/dashboard', async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { status, date, platform } = req.query;
    const where = { userId };
    if (status) where.status = status;
    if (platform) where.platform = platform;
    if (date) {
      const d = new Date(date);
      where.appliedDate = d;
    }

    const jobs = await prisma.jobApplication.findMany({
      where,
      include: { adminComments: true, cv: true },
      orderBy: { createdAt: 'desc' },
    });

    const appliedGenerations = await prisma.resumeGeneration.findMany({
      where: { userId, status: 'done', applicationStatus: 'applied' },
      orderBy: { updatedAt: 'desc' },
    });

    const startOfDay = new Date(); startOfDay.setHours(0, 0, 0, 0);
    const startOfWeek = new Date(); startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay());
    startOfWeek.setHours(0, 0, 0, 0);

    const todayJobApps = await prisma.jobApplication.count({ where: { userId, appliedDate: { gte: startOfDay } } });
    const weekJobApps = await prisma.jobApplication.count({ where: { userId, appliedDate: { gte: startOfWeek } } });
    const todayApplied = await prisma.resumeGeneration.count({ where: { userId, applicationStatus: 'applied', updatedAt: { gte: startOfDay } } });
    const weekApplied = await prisma.resumeGeneration.count({ where: { userId, applicationStatus: 'applied', updatedAt: { gte: startOfWeek } } });

    const cvs = await prisma.cV.findMany({ where: { OR: [{ userId }, { userId: null }] } });

    res.json({
      jobs,
      appliedGenerations,
      cvs,
      stats: { today: todayJobApps + todayApplied, week: weekJobApps + weekApplied },
      filters: { status: status || null, date: date || null, platform: platform || null },
    });
  } catch (e) { next(e); }
});

const storeSchema = z.object({
  job_title: z.string().min(1).max(255),
  company_name: z.string().min(1).max(255),
  job_url: z.string().url(),
  platform: z.string().min(1),
  notes: z.string().optional().nullable(),
  cv_id: z.number().int(),
  job_description: z.string().optional().nullable(),
});

router.post('/', async (req, res, next) => {
  try {
    const data = storeSchema.parse({
      ...req.body,
      cv_id: typeof req.body.cv_id === 'string' ? parseInt(req.body.cv_id, 10) : req.body.cv_id,
    });

    const cv = await prisma.cV.findFirst({ where: { id: data.cv_id, OR: [{ userId: req.user.id }, { userId: null }] } });
    if (!cv) return res.status(422).json({ error: 'cv_id not found' });

    let description = data.job_description || null;
    if (!description) {
      description = await fetchJobDescription(data.job_url);
    }

    const now = new Date();
    let job = await prisma.jobApplication.create({
      data: {
        userId: req.user.id,
        cvId: data.cv_id,
        jobTitle: data.job_title,
        companyName: data.company_name,
        jobUrl: data.job_url,
        jobDescription: description,
        platform: data.platform,
        notes: data.notes || null,
        appliedDate: new Date(now.toISOString().slice(0, 10)),
        appliedTime: now,
        status: 'pending',
      },
    });

    try {
      const result = await calculateMatchScore(job, cv);
      job = await prisma.jobApplication.update({
        where: { id: job.id },
        data: {
          cvMatchScore: result.score,
          analysisReport: result.analysis_report ?? null,
          status: result.score > 60 ? 'valid' : 'invalid',
        },
      });

      const summary = result.analysis_report?.summary_comment;
      if (summary) {
        const admin = await prisma.user.findFirst({ where: { role: 'admin' } });
        if (admin) {
          await prisma.adminComment.create({
            data: { jobApplicationId: job.id, adminId: admin.id, comment: summary },
          });
        }
      }
    } catch (e) {
      console.warn('[auto-match-failed]', e?.message || e);
    }

    res.status(201).json({ job });
  } catch (e) { next(e); }
});

router.post('/extract-details', async (req, res, next) => {
  try {
    const description = (req.body.description || '').toString();
    if (description.length < 10) return res.status(422).json({ error: 'description too short' });
    const details = await extractJobDetails(description);
    res.json(details);
  } catch (e) { next(e); }
});

// Applied Jobs (resume_generations with status=done)
router.get('/applied', async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { search, status } = req.query;
    const where = { userId, status: 'done' };
    if (status) where.applicationStatus = status;
    if (search) {
      where.OR = [
        { jobTitle: { contains: search, mode: 'insensitive' } },
        { companyName: { contains: search, mode: 'insensitive' } },
      ];
    }
    const generations = await prisma.resumeGeneration.findMany({ where, orderBy: { createdAt: 'desc' } });
    const total = await prisma.resumeGeneration.count({ where: { userId, status: 'done' } });
    const highScoreAgg = await prisma.resumeGeneration.aggregate({
      _max: { atsMatchScore: true },
      where: { userId, status: 'done' },
    });
    const startOfWeek = new Date(); startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay());
    startOfWeek.setHours(0, 0, 0, 0);
    const thisWeek = await prisma.resumeGeneration.count({
      where: { userId, status: 'done', createdAt: { gte: startOfWeek } },
    });
    res.json({
      generations,
      stats: { total, high_score: highScoreAgg._max.atsMatchScore || 0, this_week: thisWeek },
      filters: { search: search || null, status: status || null },
    });
  } catch (e) { next(e); }
});

router.patch('/applied/:id/status', async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    const gen = await prisma.resumeGeneration.findUnique({ where: { id } });
    if (!gen || gen.userId !== req.user.id) return res.status(403).json({ error: 'Forbidden' });
    const allowed = ['generated', 'applied', 'interview', 'offered', 'rejected', 'withdrawn'];
    if (!allowed.includes(req.body.application_status)) return res.status(422).json({ error: 'Invalid status' });
    const data = { applicationStatus: req.body.application_status };
    if (typeof req.body.job_url === 'string') data.jobUrl = req.body.job_url;
    const updated = await prisma.resumeGeneration.update({ where: { id }, data });
    res.json({ generation: updated });
  } catch (e) { next(e); }
});

export default router;
