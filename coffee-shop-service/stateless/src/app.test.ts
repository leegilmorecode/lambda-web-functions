import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// we mock the secondary (dynamodb) adapter only, so everything else is the real app
vi.mock('@adapters/secondary/dynamodb-adapter', () => ({
  putItem: vi.fn(async (_tableName: string, item: unknown) => item),
  getItem: vi.fn(),
  queryByPartitionKey: vi.fn(),
}));

import {
  getItem,
  putItem,
  queryByPartitionKey,
} from '@adapters/secondary/dynamodb-adapter';
import { createApp } from './app';

const app = createApp();

const storedOrder = {
  pk: 'ORDER#4f9c2b8e-6d1a-4c3e-9b7f-2a5d8e1c0f3b',
  sk: 'ORDER#4f9c2b8e-6d1a-4c3e-9b7f-2a5d8e1c0f3b',
  gsi1pk: 'CUSTOMER#lee',
  gsi1sk: '2026-12-02T09:00:00.000Z',
  id: '4f9c2b8e-6d1a-4c3e-9b7f-2a5d8e1c0f3b',
  customerId: 'lee',
  items: [
    {
      drink: 'latte',
      size: 'large',
      milk: 'oat',
      quantity: 2,
      unitPricePence: 400,
      lineTotalPence: 800,
    },
  ],
  totalPence: 800,
  currency: 'GBP',
  created: '2026-12-02T09:00:00.000Z',
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe('GET /v1/menu', () => {
  it('returns the menu with a cache header', async () => {
    const response = await request(app).get('/v1/menu');

    expect(response.status).toBe(200);
    expect(response.headers['cache-control']).toBe('public, max-age=300');
    expect(response.body.currency).toBe('GBP');
    expect(response.body.drinks).toHaveLength(6);
  });
});

describe('POST /v1/orders', () => {
  it('creates an order, pricing it from the menu', async () => {
    const response = await request(app)
      .post('/v1/orders')
      .send({
        customerId: 'lee',
        items: [
          { drink: 'latte', size: 'large', milk: 'oat', quantity: 2 },
          { drink: 'espresso', size: 'small', quantity: 1 },
        ],
      });

    expect(response.status).toBe(201);
    expect(response.headers.location).toBe(`/v1/orders/${response.body.id}`);
    expect(response.body).toMatchObject({
      customerId: 'lee',
      status: 'PLACED',
      currency: 'GBP',
      totalPence: 2 * 400 + 220,
    });
    // internal dynamodb keys are never returned
    expect(response.body).not.toHaveProperty('pk');
    expect(response.body).not.toHaveProperty('gsi1pk');

    expect(putItem).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({
        pk: `ORDER#${response.body.id}`,
        gsi1pk: 'CUSTOMER#lee',
      }),
    );
  });

  it.each([
    [
      'an unknown drink',
      {
        customerId: 'lee',
        items: [{ drink: 'tea', size: 'small', quantity: 1 }],
      },
    ],
    [
      'a client supplied price',
      {
        customerId: 'lee',
        items: [{ drink: 'latte', size: 'small', quantity: 1, price: 1 }],
      },
    ],
    ['no items', { customerId: 'lee', items: [] }],
    [
      'a quantity of zero',
      {
        customerId: 'lee',
        items: [{ drink: 'latte', size: 'small', quantity: 0 }],
      },
    ],
    [
      'a missing customerId',
      { items: [{ drink: 'latte', size: 'small', quantity: 1 }] },
    ],
    [
      'an extra top level key',
      {
        customerId: 'lee',
        total: 1,
        items: [{ drink: 'latte', size: 'small', quantity: 1 }],
      },
    ],
  ])('returns a 400 for %s', async (_, body) => {
    const response = await request(app).post('/v1/orders').send(body);

    expect(response.status).toBe(400);
    expect(response.body.message).toEqual(expect.any(String));
    expect(putItem).not.toHaveBeenCalled();
  });

  it('returns a 400 for invalid json', async () => {
    const response = await request(app)
      .post('/v1/orders')
      .set('content-type', 'application/json')
      .send('{oops');

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ message: 'Invalid JSON body' });
  });

  it('returns a 500 without leaking details when dynamodb fails', async () => {
    vi.mocked(putItem).mockRejectedValueOnce(new Error('boom: secret detail'));

    const response = await request(app)
      .post('/v1/orders')
      .send({
        customerId: 'lee',
        items: [{ drink: 'latte', size: 'small', quantity: 1 }],
      });

    expect(response.status).toBe(500);
    expect(response.body).toEqual({ message: 'An error has occurred' });
  });
});

describe('GET /v1/orders/:id', () => {
  it('returns the order with its derived status', async () => {
    vi.mocked(getItem).mockResolvedValueOnce(storedOrder);

    const response = await request(app).get(`/v1/orders/${storedOrder.id}`);

    expect(response.status).toBe(200);
    expect(response.body.id).toBe(storedOrder.id);
    expect(response.body.status).toBe('COLLECTED');
    expect(response.body).not.toHaveProperty('sk');
  });

  it('returns a 404 when the order does not exist', async () => {
    vi.mocked(getItem).mockResolvedValueOnce(undefined);

    const response = await request(app).get(`/v1/orders/${storedOrder.id}`);

    expect(response.status).toBe(404);
  });

  it('returns a 400 when the id is not a uuid', async () => {
    const response = await request(app).get('/v1/orders/not-a-uuid');

    expect(response.status).toBe(400);
    expect(getItem).not.toHaveBeenCalled();
  });
});

describe('GET /v1/orders?customerId=', () => {
  it("lists the customer's orders", async () => {
    vi.mocked(queryByPartitionKey).mockResolvedValueOnce([storedOrder]);

    const response = await request(app).get('/v1/orders?customerId=lee');

    expect(response.status).toBe(200);
    expect(response.body.orders).toHaveLength(1);
    expect(response.body.orders[0]).not.toHaveProperty('pk');
    expect(queryByPartitionKey).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({
        indexName: 'gsi1',
        partitionKeyValue: 'CUSTOMER#lee',
      }),
    );
  });

  it('returns a 400 without a customerId', async () => {
    const response = await request(app).get('/v1/orders');

    expect(response.status).toBe(400);
  });
});

describe('concurrent requests', () => {
  it('keeps request data isolated when many requests run at once', async () => {
    // simulate dynamodb latency so the requests genuinely overlap in one process,
    // as they would in a single web function execution environment
    vi.mocked(putItem).mockImplementation(
      (_tableName, item) =>
        new Promise((resolve) =>
          setTimeout(() => resolve(item), Math.random() * 50),
        ),
    );

    const customers = Array.from({ length: 50 }, (_, i) => `customer-${i}`);

    const responses = await Promise.all(
      customers.map((customerId) =>
        request(app)
          .post('/v1/orders')
          .send({
            customerId,
            items: [{ drink: 'mocha', size: 'medium', quantity: 1 }],
          }),
      ),
    );

    responses.forEach((response, i) => {
      expect(response.status).toBe(201);
      expect(response.body.customerId).toBe(customers[i]);
    });
    expect(new Set(responses.map((r) => r.body.id)).size).toBe(50);
  });
});

describe('server-rendered pages', () => {
  it('renders the menu and order form', async () => {
    const response = await request(app).get('/');

    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toContain('text/html');
    expect(response.text).toContain('<form method="post" action="/orders"');
    expect(response.text).toContain('Flat White');
    expect(response.text).toContain('href="/static/styles.css"');
  });

  it('places an order from the html form and redirects to its status page', async () => {
    const response = await request(app).post('/orders').type('form').send({
      customerId: 'lee',
      qty_latte: '2',
      size_latte: 'large',
      milk_latte: 'oat',
      qty_mocha: '0',
      size_mocha: 'medium',
      milk_mocha: '',
    });

    expect(response.status).toBe(303);
    expect(response.headers.location).toMatch(/^\/orders\/[0-9a-f-]{36}$/);
    expect(putItem).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({
        customerId: 'lee',
        totalPence: 800,
        items: [
          expect.objectContaining({ drink: 'latte', quantity: 2, milk: 'oat' }),
        ],
      }),
    );
  });

  it('renders an html error page when the form has no drinks', async () => {
    const response = await request(app)
      .post('/orders')
      .type('form')
      .send({ customerId: 'lee', qty_latte: '0', size_latte: 'small' });

    expect(response.status).toBe(400);
    expect(response.headers['content-type']).toContain('text/html');
    expect(response.text).toContain('Please check your order');
    expect(putItem).not.toHaveBeenCalled();
  });

  it('renders the order status page, uncached', async () => {
    vi.mocked(getItem).mockResolvedValueOnce(storedOrder);

    const response = await request(app).get(`/orders/${storedOrder.id}`);

    expect(response.status).toBe(200);
    expect(response.headers['cache-control']).toBe('no-store');
    expect(response.text).toContain(`data-order-id="${storedOrder.id}"`);
    expect(response.text).toContain('status-COLLECTED');
    expect(response.text).toContain('£8.00');
  });

  it('renders an html 404 for an unknown order', async () => {
    vi.mocked(getItem).mockResolvedValueOnce(undefined);

    const response = await request(app).get(`/orders/${storedOrder.id}`);

    expect(response.status).toBe(404);
    expect(response.headers['content-type']).toContain('text/html');
  });

  it("renders a customer's orders", async () => {
    vi.mocked(queryByPartitionKey).mockResolvedValueOnce([storedOrder]);

    const response = await request(app).get('/orders?customerId=lee');

    expect(response.status).toBe(200);
    expect(response.text).toContain(`href="/orders/${storedOrder.id}"`);
  });

  it('renders the my orders form without a customer id', async () => {
    const response = await request(app).get('/orders');

    expect(response.status).toBe(200);
    expect(response.text).toContain('Show orders');
    expect(queryByPartitionKey).not.toHaveBeenCalled();
  });
});

describe('unknown routes', () => {
  it('returns a json 404 under /v1', async () => {
    const response = await request(app).get('/v1/nope');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ message: 'Not found' });
  });

  it('returns a 404 with security headers', async () => {
    const response = await request(app).get('/nope');

    expect(response.status).toBe(404);
    expect(response.headers['x-content-type-options']).toBe('nosniff');
    expect(response.headers['x-powered-by']).toBeUndefined();
  });
});
