import { Router } from 'express';
import { authenticate, validate } from '../../middlewares/index.js';
import * as workoutsController from './workouts.controller.js';
import {
  completeWorkoutSchema,
  createWorkoutSchema,
  idParams,
  listQuerySchema,
  ratingSchema,
} from './workouts.schemas.js';

export const workoutsRouter = Router();

workoutsRouter.use(authenticate);

// Fixed paths come before "/:id" so "categories" and "today" are never read as an id.
workoutsRouter.get('/', validate({ query: listQuerySchema }), workoutsController.list);
workoutsRouter.get('/categories', workoutsController.categories);
workoutsRouter.get('/today', workoutsController.getToday);
workoutsRouter.post('/', validate({ body: createWorkoutSchema }), workoutsController.create);
workoutsRouter.patch(
  '/logs/:id/rating',
  validate({ params: idParams, body: ratingSchema }),
  workoutsController.rate,
);

workoutsRouter.get('/:id', validate({ params: idParams }), workoutsController.getDetail);
workoutsRouter.post(
  '/:id/complete',
  validate({ params: idParams, body: completeWorkoutSchema }),
  workoutsController.complete,
);
workoutsRouter.put('/:id/favorite', validate({ params: idParams }), workoutsController.addFavorite);
workoutsRouter.delete('/:id/favorite', validate({ params: idParams }), workoutsController.removeFavorite);
