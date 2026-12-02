import { AsyncLocalStorage } from 'node:async_hooks';

import { config } from '@config';
import pino, { type Logger } from 'pino';

// the root logger. it writes one json object per line to stdout, which lambda sends to
// cloudwatch logs. every line carries the service name and the app version, so we can
// tell which revision served a request
export const logger = pino({
  level: config.get('logLevel').toLowerCase(),
  base: {
    service: config.get('serviceName'),
    appVersion: config.get('appVersion'),
  },
  messageKey: 'message',
  timestamp: pino.stdTimeFunctions.isoTime,
  formatters: {
    // log the level as a name (INFO) rather than pino's default number (30)
    level: (label) => ({ level: label.toUpperCase() }),
  },
});

interface RequestContext {
  requestId: string;
  logger: Logger;
}

// one execution environment serves many requests at the same time, so request data
// must never be added to the shared root logger, as it would bleed into other in-flight
// requests. instead each request gets its own child logger (see request-context.ts),
// which we hold in async local storage so any code in the request can get to it.
export const requestContext = new AsyncLocalStorage<RequestContext>();

/**
 * Returns the logger for the current request (with its requestId), or the root
 * logger when called outside of a request (i.e. on startup or shutdown).
 */
export function getLogger(): Logger {
  return requestContext.getStore()?.logger ?? logger;
}
