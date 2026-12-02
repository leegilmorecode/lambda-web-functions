import type { RequestHandler } from 'express';
import { createOrderSchema } from '@schemas/create-order';
import { stripInternalKeys, validate } from '@shared';
import { createOrderUseCase } from '@use-cases/create-order';

// POST /v1/orders
// a plain express handler: no lambda event, no context, no adapter
export const createOrderAdapter: RequestHandler = async (req, res) => {
  const newOrder = validate(createOrderSchema, req.body);

  const order = await createOrderUseCase(newOrder);

  res
    .status(201)
    .location(`/v1/orders/${order.id}`)
    .json(stripInternalKeys(order));
};
