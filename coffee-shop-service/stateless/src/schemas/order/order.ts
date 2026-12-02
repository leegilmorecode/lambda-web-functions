import { currency } from '@domain/menu';
import { createOrderItemSchema, customerIdSchema } from '@schemas/create-order';
import { z } from 'zod';

export const orderItemSchema = createOrderItemSchema.extend({
  unitPricePence: z.int().positive(),
  lineTotalPence: z.int().positive(),
});

// the order entity as it is stored in dynamodb
export const orderSchema = z.strictObject({
  pk: z.string().startsWith('ORDER#'),
  sk: z.string().startsWith('ORDER#'),
  gsi1pk: z.string().startsWith('CUSTOMER#'),
  gsi1sk: z.iso.datetime(),
  id: z.uuid(),
  customerId: customerIdSchema,
  items: z.array(orderItemSchema).min(1),
  totalPence: z.int().positive(),
  currency: z.literal(currency),
  created: z.iso.datetime(),
});
