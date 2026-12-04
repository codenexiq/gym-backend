import type { RequestHandler } from 'express';
import * as nutritionService from './nutrition.service.js';

export const getDaily: RequestHandler = async (req, res) => {
  res.json(await nutritionService.getDaily(req.user!.id, String(req.query.date)));
};

export const addMeal: RequestHandler = async (req, res) => {
  res.status(201).json(await nutritionService.addMeal(req.user!.id, req.body));
};
