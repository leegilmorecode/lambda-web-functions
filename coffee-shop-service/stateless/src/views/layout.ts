import { html, type SafeHtml } from '@shared/html';

interface LayoutOptions {
  title: string;
  body: SafeHtml;
  // optional extra <head> content (i.e. a no-js refresh on the order page)
  head?: SafeHtml;
}

// the css and js are static assets: in aws they are served by cloudfront from s3,
// and locally they are served by express (see app.ts)
export const layout = ({ title, body, head }: LayoutOptions): SafeHtml =>
  html`<!doctype html>
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>${title} · Gilmore Coffee</title>
        <link rel="stylesheet" href="/static/styles.css" />
        <script type="module" src="/static/app.js"></script>
        ${head}
      </head>
      <body>
        <header class="site-header">
          <div class="wrap row">
            <a class="brand" href="/">☕ Gilmore Coffee</a>
            <nav>
              <a href="/">Menu</a>
              <a href="/orders" data-my-orders>My orders</a>
            </nav>
          </div>
        </header>
        <main class="wrap">${body}</main>
        <footer class="wrap muted">
          Server-rendered by an Express app on AWS Lambda Web Functions, behind
          Amazon CloudFront.
        </footer>
      </body>
    </html>`;
