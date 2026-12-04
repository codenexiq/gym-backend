import { Router } from 'express';
import { activityRouter } from '../modules/activity/index.js';
import { articlesRouter } from '../modules/articles/index.js';
import { exercisesRouter } from '../modules/exercises/index.js';
import { authRouter } from '../modules/auth/index.js';
import { healthRouter } from '../modules/health/index.js';
import { hydrationRouter } from '../modules/hydration/index.js';
import { nutritionRouter } from '../modules/nutrition/index.js';
import { statsRouter } from '../modules/stats/index.js';
import { usersRouter } from '../modules/users/index.js';
import { workoutsRouter } from '../modules/workouts/index.js';

// All versioned API routes are mounted here, e.g. /api/v1/auth, /api/v1/workouts.
export const apiRouter = Router();

apiRouter.use('/health', healthRouter);
apiRouter.use('/auth', authRouter);
apiRouter.use('/users', usersRouter);
apiRouter.use('/activity', activityRouter);
apiRouter.use('/workouts', workoutsRouter);
apiRouter.use('/stats', statsRouter);
apiRouter.use('/nutrition', nutritionRouter);
apiRouter.use('/hydration', hydrationRouter);
apiRouter.use('/articles', articlesRouter);
apiRouter.use('/exercises', exercisesRouter);
