import { Router } from 'express';
import { authenticate, validate } from '../../middlewares/index.js';
import * as usersController from './users.controller.js';
import { avatarSchema, updateProfileSchema } from './users.schemas.js';

export const usersRouter = Router();

// Everything here is about the currently logged-in user.
usersRouter.use(authenticate);
usersRouter.get('/me', usersController.getMe);
usersRouter.patch('/me/profile', validate({ body: updateProfileSchema }), usersController.updateProfile);
usersRouter.put('/me/avatar', validate({ body: avatarSchema }), usersController.setAvatar);
usersRouter.delete('/me/avatar', usersController.removeAvatar);
