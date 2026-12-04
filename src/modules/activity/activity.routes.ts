import { Router } from 'express';
import { authenticate, validate } from '../../middlewares/index.js';
import * as activityController from './activity.controller.js';
import { dailyQuerySchema, quickLogSchema } from './activity.schemas.js';

export const activityRouter = Router();

activityRouter.use(authenticate);
activityRouter.get('/daily', validate({ query: dailyQuerySchema }), activityController.getDaily);
activityRouter.get('/steps', validate({ query: dailyQuerySchema }), activityController.getSteps);
activityRouter.post('/quick-log', validate({ body: quickLogSchema }), activityController.quickLog);
