import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../prisma.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

router.get('/', async (req, res, next) => {
  try {
    const suggestions = await prisma.cvSuggestion.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ suggestions });
  } catch (e) { next(e); }
});

const createSchema = z.object({
  title: z.string().min(1).max(255),
  description: z.string().min(10),
  category: z.enum(['formatting', 'content', 'keywords', 'tone', 'structure', 'other']).optional(),
});

router.post('/', async (req, res, next) => {
  try {
    const data = createSchema.parse(req.body);
    const suggestion = await prisma.cvSuggestion.create({
      data: {
        userId: req.user.id,
        title: data.title,
        description: data.description,
        category: data.category || 'other',
      },
    });
    const admins = await prisma.user.findMany({ where: { role: 'admin' } });
    await Promise.all(
      admins.map((admin) =>
        prisma.adminNotification.create({
          data: {
            adminId: admin.id,
            type: 'new_suggestion',
            title: 'New Suggestion',
            message: `${req.user.name} submitted: ${data.title}`,
            data: { user_id: req.user.id, suggestion_id: suggestion.id, suggestion_title: data.title },
          },
        })
      )
    );
    res.status(201).json({ suggestion });
  } catch (e) { next(e); }
});

export default router;
