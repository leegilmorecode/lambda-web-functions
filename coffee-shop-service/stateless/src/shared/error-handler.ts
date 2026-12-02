import { ResourceNotFoundError, ValidationError } from '@errors/index';
import { errorPage } from '@views/error-page';
import type {
  ErrorRequestHandler,
  Request,
  RequestHandler,
  Response,
} from 'express';
import { getLogger } from './logger';

// errors raised by express.json() and express.urlencoded() have a type property
type BodyParserError = Error & { type?: string };

const isApiRequest = (req: Request) => req.path.startsWith('/v1/');

// the json api gets json errors, and the server-rendered pages get an html error page
function sendError(
  req: Request,
  res: Response,
  statusCode: number,
  title: string,
  message: string,
) {
  res.status(statusCode);

  if (isApiRequest(req)) {
    res.json({ message });
    return;
  }

  res
    .set('Cache-Control', 'no-store')
    .type('html')
    .send(errorPage(title, message).value);
}

/**
 * Express 5 passes rejected promises from async handlers straight to error middleware,
 * so our adapters don't need a try/catch. We map known errors to status codes here.
 */
export const errorHandler: ErrorRequestHandler = (error, req, res, _next) => {
  const logger = getLogger();

  if (error instanceof ValidationError) {
    logger.warn({ error: error.message }, 'validation error');
    sendError(req, res, 400, 'Please check your order', error.message);
    return;
  }

  if (error instanceof ResourceNotFoundError) {
    logger.warn({ error: error.message }, 'resource not found');
    sendError(req, res, 404, 'Not found', error.message);
    return;
  }

  const { type } = error as BodyParserError;
  if (type === 'entity.parse.failed') {
    logger.warn('invalid json body');
    sendError(req, res, 400, 'Bad request', 'Invalid JSON body');
    return;
  }
  if (type === 'entity.too.large') {
    logger.warn('request body too large');
    sendError(req, res, 413, 'Too large', 'Request body too large');
    return;
  }

  logger.error({ err: error }, 'unhandled error');
  sendError(req, res, 500, 'Something went wrong', 'An error has occurred');
};

export const notFoundHandler: RequestHandler = (req, res) => {
  sendError(req, res, 404, 'Not found', 'Not found');
};
