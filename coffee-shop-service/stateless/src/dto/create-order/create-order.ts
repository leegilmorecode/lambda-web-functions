import type { createOrderSchema } from '@schemas/create-order';
import type { z } from 'zod';

export type CreateOrder = z.infer<typeof createOrderSchema>;
