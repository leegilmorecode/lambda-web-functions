import type { RequestHandler } from 'express';
import { orderIdParamsSchema } from '@schemas/order-id-params';
import { validate } from '@shared';
import { getOrderUseCase } from '@use-cases/get-order';
import { orderPage } from '@views/order-page';

// GET /orders/:id
export const orderPageAdapter: RequestHandler = async (req, res) => {
  const { id } = validate(orderIdParamsSchema, req.params);

  const order = await getOrderUseCase(id);

  // personalised and changes over time, so it must never be cached
  res
    .set('Cache-Control', 'no-store')
    .type('html')
    .send(orderPage(order).value);
};
