import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../prisma.js';
import { hashPassword, verifyPassword } from '../utils/password.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

const updateSchema = z.object({
  name: z.string().min(1).max(255),
  email: z.string().email(),
});

router.patch('/', async (req, res, next) => {
  try {
    const data = updateSchema.parse(req.body);
    const user = await prisma.user.update({
      where: { id: req.user.id },
      data: { name: data.name, email: data.email, emailVerifiedAt: data.email === req.user.email ? req.user.emailVerifiedAt : null },
    });
    res.json({ user: { id: user.id, name: user.name, email: user.email, role: user.role } });
  } catch (e) { next(e); }
});

const passwordSchema = z.object({
  current_password: z.string().min(1),
  password: z.string().min(8),
});

router.put('/password', async (req, res, next) => {
  try {
    const data = passwordSchema.parse(req.body);
    const ok = await verifyPassword(data.current_password, req.user.password);
    if (!ok) return res.status(422).json({ error: 'Current password incorrect' });
    await prisma.user.update({ where: { id: req.user.id }, data: { password: await hashPassword(data.password) } });
    res.json({ ok: true });
  } catch (e) { next(e); }
});

router.delete('/', async (req, res, next) => {
  try {
    await prisma.user.delete({ where: { id: req.user.id } });
    res.json({ ok: true });
  } catch (e) { next(e); }
});

// User-profile (resume builder profile)
router.get('/details', async (req, res, next) => {
  try {
    const profile = await prisma.userProfile.findUnique({ where: { userId: req.user.id } });
    res.json({ profile });
  } catch (e) { next(e); }
});

router.put('/details', async (req, res, next) => {
  try {
    const profile = await prisma.userProfile.upsert({
      where: { userId: req.user.id },
      create: { userId: req.user.id, ...sanitiseProfile(req.body) },
      update: sanitiseProfile(req.body),
    });
    res.json({ profile });
  } catch (e) { next(e); }
});

function sanitiseProfile(b) {
  return {
    fullName: b.fullName || b.full_name || null,
    headline: b.headline || null,
    summary: b.summary || null,
    skills: b.skills || null,
    experience: b.experience || null,
    education: b.education || null,
    links: b.links || null,
    phone: b.phone || null,
    location: b.location || null,
  };
}

export default router;
