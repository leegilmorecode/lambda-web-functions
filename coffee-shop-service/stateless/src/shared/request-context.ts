import type { RequestHandler } from 'express';
import { randomUUID } from 'node:crypto';
import { pinoHttp } from 'pino-http';
import { logger, requestContext } from './logger';

// pino-http gives each request a child logger (req.log) bound to its request id, and logs
// a summary line once the response has finished
const httpLogger = pinoHttp({
  logger,
  // lambda adds the request id as the lambda-web-request-id header (there's no header locally)
  genReqId: (req) =>
    req.headers['lambda-web-request-id']?.toString() ?? randomUUID(),
  // req.log and res.log only get the request id, rather than the whole request object
  // on every line
  quietReqLogger: true,
  quietResLogger: true,
  customAttributeKeys: { reqId: 'requestId', responseTime: 'durationMs' },
  customSuccessMessage: () => 'request completed',
  customErrorMessage: () => 'request errored',
  // add req to the summary line here, as the response finishes. by then express has
  // matched the route, which it hasn't when pino-http first sees the request
  customSuccessObject: (req, _res, value) => ({ ...value, req }),
  // on a 5xx pino-http adds its own 'failed with status code 500' error and stack. we drop
  // it, as our error handler has already logged the real error with the same request id
  customErrorObject: (req, _res, _error, { err: _err, ...value }) => ({
    ...value,
    req,
  }),
  customLogLevel: (_req, res, error) =>
    error || res.statusCode >= 500 ? 'error' : 'info',
  serializers: {
    // log the matched route (i.e. /v1/orders/:id) rather than the raw url, so ids and
    // query strings are not written to the logs (and no headers, so no cookies or tokens).
    // static assets have no route as express.static is middleware, so we label them. they
    // only reach the app locally, as in aws cloudfront serves /static/* from s3
    req: (req) => ({
      method: req.method,
      route:
        req.raw.route?.path ??
        (req.url?.startsWith('/static/') ? '/static/*' : 'unmatched'),
    }),
    res: (res) => ({ statusCode: res.statusCode }),
  },
});

/**
 * Sets up request logging with pino-http, then holds the request's child logger in async
 * local storage for the life of the request, so code without access to req (use cases and
 * adapters) can log with the request id through getLogger().
 */
export const requestContextMiddleware: RequestHandler = (req, res, next) => {
  httpLogger(req, res);
  requestContext.run({ requestId: String(req.id), logger: req.log }, next);
};
