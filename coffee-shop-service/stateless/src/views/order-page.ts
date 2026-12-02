import type { OrderWithStatus } from '@dto/order';
import { formatPence, formatTime, html, type SafeHtml } from '@shared';
import { layout } from './layout';
import { statusBadge, statusSteps } from './status';

// the order status page: personalised and changing over time, so it is rendered per request
// (never cached). app.js polls the json api to update the status in place, and without js
// the page simply refreshes itself until the order is collected.
export const orderPage = (order: OrderWithStatus): SafeHtml =>
  layout({
    title: `Order ${order.id.slice(0, 8)}`,
    head:
      order.status === 'COLLECTED'
        ? undefined
        : html`<noscript><meta http-equiv="refresh" content="20" /></noscript>`,
    body: html`
      <section
        class="card"
        data-order-id="${order.id}"
        data-order-status="${order.status}"
      >
        <div class="row">
          <h1>Your order</h1>
          ${statusBadge(order.status)}
        </div>
        <p class="muted">
          Order <span class="order-id">${order.id}</span> for
          <strong>${order.customerId}</strong>, placed
          ${formatTime(order.created)}
        </p>
        ${statusSteps(order.status)}
        <ul class="list">
          ${order.items.map(
            (item) =>
              html`<li>
                <span
                  >${item.quantity} × ${item.size}
                  ${item.drink}${item.milk ? html` (${item.milk} milk)` : ''}</span
                >
                <span>${formatPence(item.lineTotalPence)}</span>
              </li>`,
          )}
        </ul>
        <div class="row">
          <strong>Total ${formatPence(order.totalPence)}</strong>
          <a href="/orders?customerId=${encodeURIComponent(order.customerId)}"
            >All my orders →</a
          >
        </div>
      </section>
    `,
  });
