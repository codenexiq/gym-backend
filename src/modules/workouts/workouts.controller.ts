import type { RequestHandler } from 'express';
import * as workoutsService from './workouts.service.js';

export const list: RequestHandler = async (req, res) => {
  // The validate middleware already parsed the optional filters.
  const filters = req.query as { category?: 'strength' | 'hiit' | 'cardio' | 'mobility' | 'yoga'; level?: 'beginner' | 'intermediate' | 'advanced' };
  res.json({ workouts: await workoutsService.listWorkouts(req.user!.id, filters) });
};

export const categories: RequestHandler = async (req, res) => {
  res.json({ categories: await workoutsService.getCategories(req.user!.id) });
};

export const getToday: RequestHandler = async (req, res) => {
  // `null` means "no workout suggested yet"; the app shows an empty state.
  res.json({ workout: await workoutsService.getTodayWorkout(req.user!.id) });
};

export const getDetail: RequestHandler = async (req, res) => {
  res.json(await workoutsService.getWorkoutDetail(req.user!.id, String(req.params.id)));
};

export const create: RequestHandler = async (req, res) => {
  res.status(201).json(await workoutsService.createWorkout(req.user!.id, req.body));
};

export const complete: RequestHandler = async (req, res) => {
  res.status(201).json(await workoutsService.completeWorkout(req.user!.id, String(req.params.id), req.body));
};

export const rate: RequestHandler = async (req, res) => {
  await workoutsService.rateWorkout(req.user!.id, String(req.params.id), req.body.rating);
  res.status(204).send();
};

export const addFavorite: RequestHandler = async (req, res) => {
  res.json(await workoutsService.setFavorite(req.user!.id, String(req.params.id), true));
};

export const removeFavorite: RequestHandler = async (req, res) => {
  res.json(await workoutsService.setFavorite(req.user!.id, String(req.params.id), false));
};
