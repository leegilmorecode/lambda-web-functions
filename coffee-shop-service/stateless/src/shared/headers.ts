import type { RequestHandler } from 'express';

const securityHeaders: Record<string, string> = {
  // pages only load scripts, styles and data from our own origin (the cloudfront domain)
  'Content-Security-Policy':
    "default-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains; preload',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Permissions-Policy': 'geolocation=(), microphone=()',
};

export const securityHeadersMiddleware: RequestHandler = (_req, res, next) => {
  res.set(securityHeaders);
  next();
};
