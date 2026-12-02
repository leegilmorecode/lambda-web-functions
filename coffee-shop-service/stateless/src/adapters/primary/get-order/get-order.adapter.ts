import type { RequestHandler } from 'express';
import { orderIdParamsSchema } from '@schemas/order-id-params';
import { stripInternalKeys, validate } from '@shared';
import { getOrderUseCase } from '@use-cases/get-order';

// GET /v1/orders/:id
export const getOrderAdapter: RequestHandler = async (req, res) => {
  const { id } = validate(orderIdParamsSchema, req.params);

  const order = await getOrderUseCase(id);

  res.json(stripInternalKeys(order));
};
