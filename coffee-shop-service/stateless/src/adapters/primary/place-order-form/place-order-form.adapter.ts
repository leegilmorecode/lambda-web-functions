import type { RequestHandler } from 'express';
import { drinks } from '@domain/menu';
import { createOrderSchema } from '@schemas/create-order';
import { validate } from '@shared';
import { createOrderUseCase } from '@use-cases/create-order';

type FormBody = Record<string, string | undefined>;

// turns the flat html form fields (qty_latte, size_latte, milk_latte...) into an order,
// keeping only the drinks with a quantity
function formToOrder(body: FormBody) {
  return {
    customerId: body.customerId,
    items: drinks
      .map((drink) => ({
        drink,
        size: body[`size_${drink}`],
        milk: body[`milk_${drink}`] || undefined,
        quantity: Number(body[`qty_${drink}`] ?? 0),
      }))
      .filter((item) => item.quantity > 0),
  };
}

// POST /orders (the server-rendered order form)
// the same use case as the json api, then post/redirect/get to the order status page
export const placeOrderFormAdapter: RequestHandler = async (req, res) => {
  const newOrder = validate(createOrderSchema, formToOrder(req.body ?? {}));

  const order = await createOrderUseCase(newOrder);

  res.redirect(303, `/orders/${order.id}`);
};
