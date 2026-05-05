// Port of AdminController — dashboard, ai-rules CRUD, suggestions response,
// notifications, user management. Impersonation flow omitted (relies on Laravel session).

import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../prisma.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { hashPassword } from '../utils/password.js';

const router = Router();
router.use(requireAuth, requireAdmin);

router.get('/dashboard', async (_req, res, next) => {
  try {
    const [users, jobs, generations, openSuggestions] = await Promise.all([
      prisma.user.count(),
      prisma.jobApplication.count(),
      prisma.resumeGeneration.count(),
      prisma.cvSuggestion.count({ where: { status: 'open' } }),
    ]);
    const recentJobs = await prisma.jobApplication.findMany({
      orderBy: { createdAt: 'desc' },
      take: 20,
      include: { user: { select: { id: true, name: true, email: true } } },
    });
    res.json({ stats: { users, jobs, generations, openSuggestions }, recentJobs });
  } catch (e) { next(e); }
});

router.get('/ai-rules', async (_req, res, next) => {
  try { res.json({ rules: await prisma.aiCvRule.findMany({ orderBy: { createdAt: 'desc' } }) }); }
  catch (e) { next(e); }
});

const ruleSchema = z.object({
  title: z.string().min(1),
  description: z.string().optional().nullable(),
  ruleText: z.string().min(1),
  category: z.string().optional().nullable(),
  active: z.boolean().optional(),
});

router.post('/ai-rules', async (req, res, next) => {
  try {
    const data = ruleSchema.parse(req.body);
    const rule = await prisma.aiCvRule.create({ data });
    res.status(201).json({ rule });
  } catch (e) { next(e); }
});

router.patch('/ai-rules/:id/toggle', async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    const rule = await prisma.aiCvRule.findUnique({ where: { id } });
    if (!rule) return res.status(404).json({ error: 'Not found' });
    const updated = await prisma.aiCvRule.update({ where: { id }, data: { active: !rule.active } });
    res.json({ rule: updated });
  } catch (e) { next(e); }
});

router.delete('/ai-rules/:id', async (req, res, next) => {
  try {
    await prisma.aiCvRule.delete({ where: { id: parseInt(req.params.id, 10) } });
    res.json({ ok: true });
  } catch (e) { next(e); }
});

router.patch('/suggestions/:id/respond', async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    const updated = await prisma.cvSuggestion.update({
      where: { id },
      data: { adminReply: req.body.reply || null, status: 'responded' },
    });
    res.json({ suggestion: updated });
  } catch (e) { next(e); }
});

router.get('/notifications', async (req, res, next) => {
  try {
    const notes = await prisma.adminNotification.findMany({
      where: { adminId: req.user.id },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    res.json({ notifications: notes });
  } catch (e) { next(e); }
});

router.post('/notifications/mark-read', async (req, res, next) => {
  try {
    await prisma.adminNotification.updateMany({
      where: { adminId: req.user.id, readAt: null },
      data: { readAt: new Date() },
    });
    res.json({ ok: true });
  } catch (e) { next(e); }
});

const userSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  password: z.string().min(8),
  role: z.enum(['user', 'admin']).default('user'),
});

router.post('/user', async (req, res, next) => {
  try {
    const data = userSchema.parse(req.body);
    const user = await prisma.user.create({
      data: { name: data.name, email: data.email, password: await hashPassword(data.password), role: data.role },
    });
    res.status(201).json({ user: { id: user.id, name: user.name, email: user.email, role: user.role } });
  } catch (e) { next(e); }
});

router.delete('/user/:id', async (req, res, next) => {
  try {
    await prisma.user.delete({ where: { id: parseInt(req.params.id, 10) } });
    res.json({ ok: true });
  } catch (e) { next(e); }
});

router.post('/jobs/:id/validate', async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    const job = await prisma.jobApplication.update({
      where: { id },
      data: { status: req.body.valid ? 'valid' : 'invalid' },
    });
    res.json({ job });
  } catch (e) { next(e); }
});

export default router;
