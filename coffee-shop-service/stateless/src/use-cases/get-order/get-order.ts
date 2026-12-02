import { getItem } from '@adapters/secondary/dynamodb-adapter';
import { config } from '@config';
import { deriveStatus, getOrderAgeSeconds } from '@domain/order-status';
import type { Order, OrderWithStatus } from '@dto/order';
import { ResourceNotFoundError } from '@errors/index';
import { getLogger } from '@shared';

const tableName = config.get('tableName');

export async function getOrderUseCase(
  orderId: string,
): Promise<OrderWithStatus> {
  const logger = getLogger();

  const order = await getItem<Order>(tableName, {
    pk: `ORDER#${orderId}`,
    sk: `ORDER#${orderId}`,
  });

  if (!order) {
    throw new ResourceNotFoundError(`order ${orderId} not found`);
  }

  const now = new Date();
  const status = deriveStatus(order.created, now);

  // the status is derived on every read, so this is where we can see an order move along
  logger.info(
    {
      orderId,
      status,
      ageSeconds: getOrderAgeSeconds(order.created, now),
      totalPence: order.totalPence,
    },
    'order retrieved',
  );

  return { ...order, status };
}
