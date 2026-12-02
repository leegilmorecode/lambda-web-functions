import { randomUUID } from 'node:crypto';

import { putItem } from '@adapters/secondary/dynamodb-adapter';
import { config } from '@config';
import { currency, getPricePence } from '@domain/menu';
import { deriveStatus } from '@domain/order-status';
import type { CreateOrder } from '@dto/create-order';
import type { Order, OrderWithStatus } from '@dto/order';
import { orderSchema } from '@schemas/order';
import { getISOString, getLogger, validate } from '@shared';

const tableName = config.get('tableName');

export async function createOrderUseCase(
  newOrder: CreateOrder,
): Promise<OrderWithStatus> {
  const logger = getLogger();

  const orderId = randomUUID();
  const created = getISOString();

  // we price the order from our own menu (never trust prices from the client)
  const items = newOrder.items.map((item) => {
    const unitPricePence = getPricePence(item.drink, item.size);
    return {
      ...item,
      unitPricePence,
      lineTotalPence: unitPricePence * item.quantity,
    };
  });

  const totalPence = items.reduce((sum, item) => sum + item.lineTotalPence, 0);

  const order: Order = validate(orderSchema, {
    pk: `ORDER#${orderId}`,
    sk: `ORDER#${orderId}`,
    gsi1pk: `CUSTOMER#${newOrder.customerId}`,
    gsi1sk: created,
    id: orderId,
    customerId: newOrder.customerId,
    items,
    totalPence,
    currency,
    created,
  });

  await putItem(tableName, order);

  const status = deriveStatus(order.created);

  // the business summary of the order: what was ordered, what it cost and its status.
  // no customerId, as we keep personal data out of the logs
  logger.info(
    {
      orderId,
      status,
      totalPence,
      currency,
      lineCount: items.length,
      drinkCount: items.reduce((sum, item) => sum + item.quantity, 0),
      items: items.map(({ drink, size, milk, quantity, lineTotalPence }) => ({
        drink,
        size,
        milk,
        quantity,
        lineTotalPence,
      })),
    },
    'order created',
  );

  return { ...order, status };
}
