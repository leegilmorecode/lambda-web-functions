import type { RequestHandler } from 'express';
import { currency, menu, milks, sizes } from '@domain/menu';

// GET /v1/menu
// the menu rarely changes, so we let cloudfront cache it at the edge for a short time
export const getMenuAdapter: RequestHandler = (_req, res) => {
  res
    .set('Cache-Control', 'public, max-age=300')
    .json({ currency, sizes, milks, drinks: menu });
};
