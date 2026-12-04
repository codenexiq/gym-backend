import { Router } from 'express';
import { authenticate, validate } from '../../middlewares/index.js';
import * as hydrationController from './hydration.controller.js';
import { addWaterSchema, hydrationQuerySchema } from './hydration.schemas.js';

export const hydrationRouter = Router();

hydrationRouter.use(authenticate);
hydrationRouter.get('/daily', validate({ query: hydrationQuerySchema }), hydrationController.getDaily);
hydrationRouter.post('/logs', validate({ body: addWaterSchema }), hydrationController.addWater);
