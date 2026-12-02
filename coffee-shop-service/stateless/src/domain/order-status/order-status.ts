export const orderStatuses = [
  'PLACED',
  'PREPARING',
  'READY',
  'COLLECTED',
] as const;

export type OrderStatus = (typeof orderStatuses)[number];

const MINUTE = 60 * 1000;

// for this demo the status isn't stored, it is derived from how long ago the order was placed
// (in a real coffee shop the baristas would move the order along)
const thresholds: { status: OrderStatus; underMs: number }[] = [
  { status: 'PLACED', underMs: 1 * MINUTE },
  { status: 'PREPARING', underMs: 3 * MINUTE },
  { status: 'READY', underMs: 10 * MINUTE },
];

const getElapsedMs = (createdIso: string, now: Date): number =>
  now.getTime() - new Date(createdIso).getTime();

export function deriveStatus(
  createdIso: string,
  now: Date = new Date(),
): OrderStatus {
  const elapsedMs = getElapsedMs(createdIso, now);

  const match = thresholds.find(({ underMs }) => elapsedMs < underMs);

  return match ? match.status : 'COLLECTED';
}

// how long ago the order was placed, in whole seconds (handy in logs next to the status)
export function getOrderAgeSeconds(
  createdIso: string,
  now: Date = new Date(),
): number {
  return Math.floor(getElapsedMs(createdIso, now) / 1000);
}

// how many orders are in each status (every status is present, even with a count of 0)
export function countByStatus(
  statuses: readonly OrderStatus[],
): Record<OrderStatus, number> {
  const counts = Object.fromEntries(
    orderStatuses.map((status) => [status, 0]),
  ) as Record<OrderStatus, number>;

  for (const status of statuses) counts[status] += 1;

  return counts;
}
