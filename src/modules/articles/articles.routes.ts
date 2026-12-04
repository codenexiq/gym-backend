import { Router } from 'express';
import { authenticate } from '../../middlewares/index.js';
import * as articlesController from './articles.controller.js';

export const articlesRouter = Router();

articlesRouter.use(authenticate);
articlesRouter.get('/', articlesController.list);
