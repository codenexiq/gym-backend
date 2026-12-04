import type { RequestHandler } from 'express';
import * as articlesService from './articles.service.js';

export const list: RequestHandler = async (_req, res) => {
  res.json({ articles: await articlesService.listArticles() });
};
