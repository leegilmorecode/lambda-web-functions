import { html, type SafeHtml } from '@shared/html';
import { layout } from './layout';

export const errorPage = (title: string, message: string): SafeHtml =>
  layout({
    title,
    body: html`
      <section class="card">
        <h1>${title}</h1>
        <pre class="error-message">${message}</pre>
        <p><a href="/">← Back to the menu</a></p>
      </section>
    `,
  });
