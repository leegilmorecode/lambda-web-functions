import { config } from '@config';
import { logger } from '@shared';
import { createApp } from './app';

// lambda gives us the address to listen on in AWS_LAMBDA_HTTP_ENDPOINT (host:port),
// and we fall back to localhost:3000 when running locally
const httpEndpoint = config.get('httpEndpoint');
const separator = httpEndpoint.lastIndexOf(':');
const host = httpEndpoint.slice(0, separator);
const port = Number(httpEndpoint.slice(separator + 1));

const app = createApp();

// the server must be listening within 10 seconds of the environment starting
app.listen(port, host, (error) => {
  if (error) {
    logger.error({ err: error }, 'failed to start the server');
    process.exit(1);
  }
  logger.info({ host, port }, 'gilmore coffee api listening');
});

// when lambda retires an environment it stops routing new requests to it, lets in-flight
// requests finish on a best-effort basis, then sends SIGTERM. by then the connections are
// already drained, so there is no need to close the server: we have up to 1 second for any
// short cleanup (the logger doesn't buffer, so there is nothing to flush) and then we exit.
// lambda can't guarantee this handler runs in every failure mode, so don't rely on it.
process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down');
  process.exit(0);
});
