/**
 * Post-deployment smoke test.
 *
 * An Active revision or endpoint doesn't prove our server actually started (Lambda doesn't
 * check that it is listening), so after each deploy we send real requests through cloudfront.
 *
 * usage: npm run smoke                (reads the urls from cdk-outputs.json after a deploy)
 *        npm run smoke -- https://dxxxx.cloudfront.net
 */

import { strict as assert } from 'node:assert';
import { existsSync, readFileSync } from 'node:fs';

type Outputs = Record<string, Record<string, string>>;

function getUrls(): { distributionUrl: string; endpointUrl?: string } {
  const [arg] = process.argv.slice(2);
  if (arg) return { distributionUrl: arg.replace(/\/$/, '') };

  if (!existsSync('cdk-outputs.json')) {
    throw new Error(
      'pass the distribution url, or deploy first to create cdk-outputs.json',
    );
  }

  const outputs: Outputs = JSON.parse(readFileSync('cdk-outputs.json', 'utf8'));
  const stack = Object.values(outputs).find((o) => o.DistributionUrl);
  if (!stack) throw new Error('no DistributionUrl found in cdk-outputs.json');

  return {
    distributionUrl: stack.DistributionUrl,
    endpointUrl: stack.WebFunctionEndpointUrl,
  };
}

async function check(name: string, fn: () => Promise<void>) {
  const start = performance.now();
  await fn();
  console.log(`✔ ${name} (${Math.round(performance.now() - start)}ms)`);
}

async function main() {
  const { distributionUrl, endpointUrl } = getUrls();
  const customerId = `smoke-${Date.now()}`;
  let orderId = '';

  console.log(`smoke testing ${distributionUrl}\n`);

  // the first request may include a cold start (scale from zero)
  await check('GET /v1/menu', async () => {
    const response = await fetch(`${distributionUrl}/v1/menu`);
    assert.equal(response.status, 200);
    const body = (await response.json()) as { drinks: unknown[] };
    assert.ok(body.drinks.length > 0);
  });

  // the server-rendered menu page (from the web function)
  await check('GET / (server-rendered page)', async () => {
    const response = await fetch(`${distributionUrl}/`);
    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-type') ?? '', /text\/html/);
    assert.match(await response.text(), /action="\/orders"/);
  });

  // static assets come from s3 via cloudfront, never from the web function
  await check('GET /static/styles.css (from s3)', async () => {
    const response = await fetch(`${distributionUrl}/static/styles.css`);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('server'), 'AmazonS3');
  });

  // a POST through cloudfront: oac signs it with an unsigned payload, so no body hash needed
  await check('POST /v1/orders', async () => {
    const response = await fetch(`${distributionUrl}/v1/orders`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        customerId,
        items: [
          { drink: 'flat-white', size: 'medium', milk: 'oat', quantity: 1 },
        ],
      }),
    });
    assert.equal(response.status, 201, await response.clone().text());
    const order = (await response.json()) as { id: string; status: string };
    assert.equal(order.status, 'PLACED');
    orderId = order.id;
  });

  await check('GET /v1/orders/:id', async () => {
    const response = await fetch(`${distributionUrl}/v1/orders/${orderId}`);
    assert.equal(response.status, 200);
    const order = (await response.json()) as { id: string };
    assert.equal(order.id, orderId);
  });

  await check('GET /v1/orders?customerId=', async () => {
    const response = await fetch(
      `${distributionUrl}/v1/orders?customerId=${customerId}`,
    );
    assert.equal(response.status, 200);
    const { orders } = (await response.json()) as { orders: unknown[] };
    assert.equal(orders.length, 1);
  });

  // the endpoint uses IAM auth, so going around cloudfront without signing is refused
  if (endpointUrl) {
    await check('direct (unsigned) endpoint request is refused', async () => {
      const response = await fetch(`${endpointUrl}/v1/menu`);
      assert.equal(response.status, 403);
    });
  }

  console.log('\nall smoke tests passed');
}

main().catch((error) => {
  console.error('\n✖ smoke test failed:', error.message);
  process.exit(1);
});
