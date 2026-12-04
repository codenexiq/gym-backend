import { Router } from 'express';
import { z } from 'zod';
import { authenticate, validate } from '../../middlewares/index.js';
import { listExercises } from './exercises.service.js';

export const exercisesRouter = Router();

const querySchema = z.object({ search: z.string().trim().max(50).optional() });

exercisesRouter.use(authenticate);
exercisesRouter.get('/', validate({ query: querySchema }), async (req, res) => {
  const { search } = req.query as { search?: string };
  res.json({ exercises: await listExercises(search) });
});
