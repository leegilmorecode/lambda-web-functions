import type { RequestHandler } from 'express';
import { listOrdersQuerySchema } from '@schemas/list-orders-query';
import { stripInternalKeys, validate } from '@shared';
import { listOrdersUseCase } from '@use-cases/list-orders';

// GET /v1/orders?customerId=<customerId>
export const listOrdersAdapter: RequestHandler = async (req, res) => {
  const { customerId } = validate(listOrdersQuerySchema, req.query);

  const orders = await listOrdersUseCase(customerId);

  res.json({ orders: orders.map(stripInternalKeys) });
};
