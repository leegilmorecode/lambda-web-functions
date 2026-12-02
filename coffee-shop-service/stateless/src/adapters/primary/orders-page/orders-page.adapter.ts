import type { RequestHandler } from 'express';
import { listOrdersQuerySchema } from '@schemas/list-orders-query';
import { validate } from '@shared';
import { listOrdersUseCase } from '@use-cases/list-orders';
import { ordersPage } from '@views/orders-page';

// GET /orders and GET /orders?customerId=<customerId>
export const ordersPageAdapter: RequestHandler = async (req, res) => {
  res.set('Cache-Control', 'no-store').type('html');

  if (!req.query.customerId) {
    res.send(ordersPage(undefined, []).value);
    return;
  }

  const { customerId } = validate(listOrdersQuerySchema, req.query);

  const orders = await listOrdersUseCase(customerId);

  res.send(ordersPage(customerId, orders).value);
};
