import { customerIdSchema } from '@schemas/create-order';
import { z } from 'zod';

export const listOrdersQuerySchema = z.object({
  customerId: customerIdSchema,
});
