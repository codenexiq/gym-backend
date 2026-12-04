import { Router } from 'express';
import { authenticate, validate } from '../../middlewares/index.js';
import * as statsController from './stats.controller.js';
import { measurementSchema, overviewQuerySchema, progressQuerySchema } from './stats.schemas.js';

export const statsRouter = Router();

statsRouter.use(authenticate);
statsRouter.get('/progress', validate({ query: progressQuerySchema }), statsController.getProgress);
statsRouter.get('/overview', validate({ query: overviewQuerySchema }), statsController.getOverview);
statsRouter.get('/measurements', statsController.listMeasurements);
statsRouter.post('/measurements', validate({ body: measurementSchema }), statsController.saveMeasurement);
