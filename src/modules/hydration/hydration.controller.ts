import type { RequestHandler } from 'express';
import * as hydrationService from './hydration.service.js';

export const getDaily: RequestHandler = async (req, res) => {
  res.json(await hydrationService.getDaily(req.user!.id, String(req.query.date)));
};

export const addWater: RequestHandler = async (req, res) => {
  res.status(201).json(await hydrationService.addWater(req.user!.id, req.body));
};
