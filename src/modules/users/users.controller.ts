import type { RequestHandler } from 'express';
import * as usersService from './users.service.js';

export const getMe: RequestHandler = async (req, res) => {
  const me = await usersService.getMe(req.user!.id);
  res.json(me);
};

export const updateProfile: RequestHandler = async (req, res) => {
  const me = await usersService.updateProfile(req.user!.id, req.body);
  res.json(me);
};

export const setAvatar: RequestHandler = async (req, res) => {
  const { image } = req.body as { image: string };
  res.json(await usersService.setAvatar(req.user!.id, image));
};

export const removeAvatar: RequestHandler = async (req, res) => {
  res.json(await usersService.removeAvatar(req.user!.id));
};
