import type { OrderWithStatus } from '@dto/order';
import { formatPence, formatTime, html, type SafeHtml } from '@shared';
import { layout } from './layout';
import { statusBadge } from './status';

export const ordersPage = (
  customerId: string | undefined,
  orders: OrderWithStatus[],
): SafeHtml =>
  layout({
    title: 'My orders',
    body: html`
      <section class="card">
        <h1>My orders</h1>
        <form method="get" action="/orders" class="row start">
          <label for="customerId" class="visually-hidden">Customer ID</label>
          <input
            id="customerId"
            name="customerId"
            required
            maxlength="64"
            pattern="[a-zA-Z0-9_-]+"
            placeholder="Customer ID"
            value="${customerId ?? ''}"
            autocomplete="off"
            data-customer-id
          />
          <button type="submit">Show orders</button>
        </form>
      </section>
      ${
        customerId
          ? html`<section class="card">
              ${
                orders.length === 0
                  ? html`<p class="muted">
                      No orders yet for ${customerId}.
                      <a href="/">Order a coffee →</a>
                    </p>`
                  : html`<ul class="list">
                      ${orders.map(
                        (order) =>
                          html`<li>
                            <a class="order-meta" href="/orders/${order.id}">
                              <strong
                                >${order.items.reduce((count, item) => count + item.quantity, 0)}
                                drink(s) ·
                                ${formatPence(order.totalPence)}</strong
                              >
                              <span class="muted"
                                >${formatTime(order.created)}</span
                              >
                            </a>
                            ${statusBadge(order.status)}
                          </li>`,
                      )}
                    </ul>`
              }
            </section>`
          : ''
      }
    `,
  });
