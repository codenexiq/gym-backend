import type { RequestHandler } from 'express';
import * as measurementsService from './stats.measurements.service.js';
import * as overviewService from './stats.overview.service.js';
import type { MeasurementInput } from './stats.schemas.js';
import * as statsService from './stats.service.js';

export const getProgress: RequestHandler = async (req, res) => {
  // The validate middleware already parsed and defaulted these values.
  const { range, date, tzOffset } = req.query as unknown as {
    range: 'week' | 'month' | 'year';
    date: string;
    tzOffset: number;
  };
  res.json(await statsService.getProgress(req.user!.id, { range, date, tzOffset }));
};

export const getOverview: RequestHandler = async (req, res) => {
  const { date, tzOffset } = req.query as unknown as { date: string; tzOffset: number };
  res.json(await overviewService.getOverview(req.user!.id, { date, tzOffset }));
};

export const listMeasurements: RequestHandler = async (req, res) => {
  res.json({ entries: await measurementsService.listMeasurements(req.user!.id) });
};

export const saveMeasurement: RequestHandler = async (req, res) => {
  res.json({ entries: await measurementsService.saveMeasurement(req.user!.id, req.body as MeasurementInput) });
};
