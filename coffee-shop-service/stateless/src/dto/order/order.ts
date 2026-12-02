import type { OrderStatus } from '@domain/order-status';
import type { orderSchema } from '@schemas/order';
import type { z } from 'zod';

// the order entity as stored in dynamodb
export type Order = z.infer<typeof orderSchema>;

// the order with its derived status
export type OrderWithStatus = Order & { status: OrderStatus };
