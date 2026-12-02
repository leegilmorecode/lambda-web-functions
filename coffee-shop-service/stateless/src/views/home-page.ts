import { menu, milks, sizes } from '@domain/menu';
import { formatPence, html, type SafeHtml } from '@shared';
import { layout } from './layout';

// the menu and order form, rendered on the server. the form is a plain html form post,
// so ordering works without any client-side javascript (app.js only adds a live total)
export const homePage = (): SafeHtml =>
  layout({
    title: 'Menu',
    body: html`
      <section class="card">
        <h1>Order ahead</h1>
        <p class="muted">
          Pick your drinks, tell us who you are, and we'll have them ready.
        </p>
      </section>
      <form method="post" action="/orders" class="card" data-order-form>
        <label for="customerId">Customer ID</label>
        <input
          id="customerId"
          name="customerId"
          required
          maxlength="64"
          pattern="[a-zA-Z0-9_-]+"
          placeholder="e.g. lee"
          autocomplete="off"
          data-customer-id
        />
        <p class="muted">Letters, numbers, dashes and underscores.</p>

        <div class="menu-grid">
          ${menu.map(
            (drink) => html`
              <fieldset class="drink" data-drink="${drink.id}">
                <legend><h2>${drink.name}</h2></legend>
                <p class="muted">${drink.description}</p>
                <p class="prices">
                  ${sizes.map(
                    (size) =>
                      html`<span data-price-${size}="${drink.pricesPence[size]}"
                        >${size} ${formatPence(drink.pricesPence[size])}</span
                      >`,
                  )}
                </p>
                <div class="controls">
                  <label
                    >Size
                    <select name="size_${drink.id}">
                      ${sizes.map((size) => html`<option value="${size}" ${size === 'medium' ? html`selected` : ''}>${size}</option>`)}
                    </select>
                  </label>
                  <label
                    >Milk
                    <select name="milk_${drink.id}">
                      <option value="">none</option>
                      ${milks.map((milk) => html`<option value="${milk}">${milk}</option>`)}
                    </select>
                  </label>
                  <label
                    >Qty
                    <input
                      type="number"
                      name="qty_${drink.id}"
                      min="0"
                      max="10"
                      value="0"
                    />
                  </label>
                </div>
              </fieldset>
            `,
          )}
        </div>

        <div class="row form-actions">
          <strong>Total: <span data-total>£0.00</span></strong>
          <button type="submit">Place order</button>
        </div>
      </form>
    `,
  });
