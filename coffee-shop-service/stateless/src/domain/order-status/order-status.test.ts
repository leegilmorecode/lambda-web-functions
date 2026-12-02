import { describe, expect, it } from 'vitest';
import {
  countByStatus,
  deriveStatus,
  getOrderAgeSeconds,
} from './order-status';

const created = '2026-12-02T09:00:00.000Z';
const minutesLater = (minutes: number) =>
  new Date(new Date(created).getTime() + minutes * 60 * 1000);

describe('deriveStatus', () => {
  it.each([
    [0, 'PLACED'],
    [0.99, 'PLACED'],
    [1, 'PREPARING'],
    [2.99, 'PREPARING'],
    [3, 'READY'],
    [9.99, 'READY'],
    [10, 'COLLECTED'],
    [120, 'COLLECTED'],
  ])('after %s minute(s) the order is %s', (minutes, expected) => {
    expect(deriveStatus(created, minutesLater(minutes))).toBe(expected);
  });
});

describe('getOrderAgeSeconds', () => {
  it('returns the whole seconds since the order was placed', () => {
    expect(getOrderAgeSeconds(created, minutesLater(2.5))).toBe(150);
  });
});

describe('countByStatus', () => {
  it('counts each status, including those with no orders', () => {
    expect(countByStatus(['READY', 'PLACED', 'READY'])).toEqual({
      PLACED: 1,
      PREPARING: 0,
      READY: 2,
      COLLECTED: 0,
    });
  });
});
