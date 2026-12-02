import { queryByPartitionKey } from '@adapters/secondary/dynamodb-adapter';
import { config } from '@config';
import { countByStatus, deriveStatus } from '@domain/order-status';
import type { Order, OrderWithStatus } from '@dto/order';
import { getLogger } from '@shared';

const tableName = config.get('tableName');

export async function listOrdersUseCase(
  customerId: string,
): Promise<OrderWithStatus[]> {
  const logger = getLogger();

  // gsi1 is keyed on CUSTOMER#<customerId> and sorted by created date
  const orders = await queryByPartitionKey<Order>(tableName, {
    indexName: 'gsi1',
    partitionKeyName: 'gsi1pk',
    partitionKeyValue: `CUSTOMER#${customerId}`,
    newestFirst: true,
  });

  const now = new Date();
  const ordersWithStatus = orders.map((order) => ({
    ...order,
    status: deriveStatus(order.created, now),
  }));

  logger.info(
    {
      count: ordersWithStatus.length,
      statusCounts: countByStatus(ordersWithStatus.map(({ status }) => status)),
    },
    'orders listed',
  );

  return ordersWithStatus;
}
