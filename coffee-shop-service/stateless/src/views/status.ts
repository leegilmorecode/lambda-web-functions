import { orderStatuses, type OrderStatus } from '@domain/order-status';
import { html, type SafeHtml } from '@shared/html';

const labels: Record<OrderStatus, string> = {
  PLACED: 'Placed',
  PREPARING: 'Preparing',
  READY: 'Ready to collect',
  COLLECTED: 'Collected',
};

export const statusBadge = (status: OrderStatus): SafeHtml =>
  html`<span class="status status-${status}" data-status
    >${labels[status]}</span
  >`;

export const statusSteps = (status: OrderStatus): SafeHtml => {
  const current = orderStatuses.indexOf(status);
  return html`<ol class="steps" data-steps>
    ${orderStatuses.map(
      (step, i) =>
        html`<li class="${i <= current ? 'done' : ''}" data-step="${step}">
          ${labels[step]}
        </li>`,
    )}
  </ol>`;
};
