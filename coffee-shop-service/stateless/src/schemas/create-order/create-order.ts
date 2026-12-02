import { drinks, milks, sizes } from '@domain/menu';
import { z } from 'zod';

export const customerIdSchema = z
  .string()
  .trim()
  .min(1)
  .max(64)
  .regex(/^[a-zA-Z0-9_-]+$/, 'customerId must be alphanumeric');

export const createOrderItemSchema = z.strictObject({
  drink: z.enum(drinks),
  size: z.enum(sizes),
  milk: z.enum(milks).optional(),
  quantity: z.int().min(1).max(10),
});

// note: the client never sends prices or a total, we calculate those from the menu
export const createOrderSchema = z.strictObject({
  customerId: customerIdSchema,
  items: z.array(createOrderItemSchema).min(1).max(10),
});
