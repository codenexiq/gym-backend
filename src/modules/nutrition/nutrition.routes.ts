import { Router } from 'express';
import { authenticate, validate } from '../../middlewares/index.js';
import * as nutritionController from './nutrition.controller.js';
import { addMealSchema, nutritionQuerySchema } from './nutrition.schemas.js';

export const nutritionRouter = Router();

nutritionRouter.use(authenticate);
nutritionRouter.get('/daily', validate({ query: nutritionQuerySchema }), nutritionController.getDaily);
nutritionRouter.post('/meals', validate({ body: addMealSchema }), nutritionController.addMeal);
