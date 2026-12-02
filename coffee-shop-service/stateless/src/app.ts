import path from 'node:path';

import express, { type Express } from 'express';

import { createOrderAdapter } from '@adapters/primary/create-order/create-order.adapter';
import { getMenuAdapter } from '@adapters/primary/get-menu/get-menu.adapter';
import { getOrderAdapter } from '@adapters/primary/get-order/get-order.adapter';
import { homePageAdapter } from '@adapters/primary/home-page/home-page.adapter';
import { listOrdersAdapter } from '@adapters/primary/list-orders/list-orders.adapter';
import { orderPageAdapter } from '@adapters/primary/order-page/order-page.adapter';
import { ordersPageAdapter } from '@adapters/primary/orders-page/orders-page.adapter';
import { placeOrderFormAdapter } from '@adapters/primary/place-order-form/place-order-form.adapter';
import { config } from '@config';
import {
  errorHandler,
  notFoundHandler,
  requestContextMiddleware,
  securityHeadersMiddleware,
} from '@shared';

/**
 * Creates the express app. This is a standard express app with nothing lambda specific
 * in it, so it runs the same with `npm run dev` locally as it does on lambda web functions.
 */
export function createApp(): Express {
  const app = express();

  app.disable('x-powered-by');

  // a child logger per request first, so everything after it (including body parsing errors)
  // is logged with the request id
  app.use(requestContextMiddleware);
  app.use(securityHeadersMiddleware);

  // in aws, cloudfront serves /static/* from s3 so those requests never reach the function.
  // locally there is no cloudfront, so express serves the same files instead
  if (config.get('stage') === 'local') {
    app.use('/static', express.static(path.join(__dirname, '../public')));
  }

  // parse bodies (with a small limit, as we only accept small orders)
  app.use(express.json({ limit: '16kb' }));
  app.use(express.urlencoded({ extended: false, limit: '16kb' }));

  // server-rendered pages
  app.get('/', homePageAdapter);
  app.post('/orders', placeOrderFormAdapter);
  app.get('/orders', ordersPageAdapter);
  app.get('/orders/:id', orderPageAdapter);

  // json api
  app.get('/v1/menu', getMenuAdapter);
  app.post('/v1/orders', createOrderAdapter);
  app.get('/v1/orders', listOrdersAdapter);
  app.get('/v1/orders/:id', getOrderAdapter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
