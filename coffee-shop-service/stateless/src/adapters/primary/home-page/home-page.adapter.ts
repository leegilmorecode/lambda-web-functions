import type { RequestHandler } from 'express';
import { homePage } from '@views/home-page';

// GET /
export const homePageAdapter: RequestHandler = (_req, res) => {
  res.set('Cache-Control', 'no-cache').type('html').send(homePage().value);
};
