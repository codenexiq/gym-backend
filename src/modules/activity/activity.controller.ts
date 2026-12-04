import type { RequestHandler } from 'express';
import * as activityService from './activity.service.js';

export const getDaily: RequestHandler = async (req, res) => {
  const date = String(req.query.date);
  res.json(await activityService.getDaily(req.user!.id, date));
};

export const getSteps: RequestHandler = async (req, res) => {
  res.json(await activityService.getSteps(req.user!.id, String(req.query.date)));
};

export const quickLog: RequestHandler = async (req, res) => {
  res.status(201).json(await activityService.quickLog(req.user!.id, req.body));
};
