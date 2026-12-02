// progressive enhancement only: every page works without this script.
// served as a static asset (from s3 via cloudfront in aws, by express locally)

const CUSTOMER_KEY = 'gilmore-coffee:customerId';
const POLL_MS = 10_000;

const labels = {
  PLACED: 'Placed',
  PREPARING: 'Preparing',
  READY: 'Ready to collect',
  COLLECTED: 'Collected',
};
const steps = Object.keys(labels);

const formatPence = (pence) => `£${(pence / 100).toFixed(2)}`;

// remember the customer id on this device, and use it for the "my orders" link
function rememberCustomer() {
  const saved = localStorage.getItem(CUSTOMER_KEY);
  const link = document.querySelector('[data-my-orders]');
  if (saved && link)
    link.href = `/orders?customerId=${encodeURIComponent(saved)}`;

  for (const input of document.querySelectorAll('[data-customer-id]')) {
    if (!input.value && saved) input.value = saved;
    input.form?.addEventListener('submit', () => {
      if (input.checkValidity())
        localStorage.setItem(CUSTOMER_KEY, input.value.trim());
    });
  }
}

// show a running total on the order form (the server still prices the order itself)
function liveTotal() {
  const form = document.querySelector('[data-order-form]');
  const total = document.querySelector('[data-total]');
  if (!form || !total) return;

  const update = () => {
    let pence = 0;
    for (const drink of form.querySelectorAll('[data-drink]')) {
      const id = drink.dataset.drink;
      const quantity = Number(form.elements[`qty_${id}`].value) || 0;
      const size = form.elements[`size_${id}`].value;
      const price = Number(
        drink
          .querySelector(`[data-price-${size}]`)
          ?.getAttribute(`data-price-${size}`),
      );
      pence += quantity * (price || 0);
    }
    total.textContent = formatPence(pence);
  };

  form.addEventListener('input', update);
  update();
}

// keep the order status page up to date by polling the json api
function pollOrderStatus() {
  const card = document.querySelector('[data-order-id]');
  if (!card || card.dataset.orderStatus === 'COLLECTED') return;

  const badge = card.querySelector('[data-status]');

  const timer = setInterval(async () => {
    try {
      const response = await fetch(
        `/v1/orders/${encodeURIComponent(card.dataset.orderId)}`,
      );
      if (!response.ok) return;
      const { status } = await response.json();
      if (!labels[status]) return;

      card.dataset.orderStatus = status;
      badge.textContent = labels[status];
      badge.className = `status status-${status}`;

      const current = steps.indexOf(status);
      for (const step of card.querySelectorAll('[data-step]')) {
        step.classList.toggle(
          'done',
          steps.indexOf(step.dataset.step) <= current,
        );
      }

      if (status === 'COLLECTED') clearInterval(timer);
    } catch {
      // ignore transient network errors, we'll try again on the next tick
    }
  }, POLL_MS);
}

rememberCustomer();
liveTotal();
pollOrderStatus();
