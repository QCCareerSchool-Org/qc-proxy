import type { ErrorRequestHandler } from 'express';
import { STATUS_CODES } from 'node:http';

import { PROXY_ERROR_HEADER, PROXY_ERROR_SOURCE } from './constants.js';

interface HttpLikeError {
  status?: unknown;
  statusCode?: unknown;
}

/**
 * Final Express error handler that normalizes parser and unexpected errors into JSON responses.
 * Must be mounted after all routes so body-parser errors and route errors reach it.
 *
 * @param error Error passed through Express middleware.
 * @param _req Incoming Express request, unused because error responses are generic.
 * @param res Express response.
 * @param next Express next callback used when headers were already sent.
 */
export const errorHandler: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }

  const status = getErrorStatus(error);

  if (status >= 500) {
    console.error('Unhandled request error', error);
  }

  res.setHeader(PROXY_ERROR_HEADER, 'true');
  res.status(status).json({ error: getErrorMessage(status), source: PROXY_ERROR_SOURCE });
};

/**
 * Reads an HTTP-style status from errors produced by Express middleware.
 *
 * @param error Unknown thrown or forwarded error.
 * @returns A valid HTTP error status, defaulting to 500.
 */
const getErrorStatus = (error: unknown): number => {
  if (typeof error !== 'object' || error === null) {
    return 500;
  }

  const httpError = error as HttpLikeError;
  const status = typeof httpError.status === 'number' ? httpError.status : httpError.statusCode;

  return typeof status === 'number' && status >= 400 && status < 600 ? status : 500;
};

/**
 * Converts internal status handling into a standard client-safe HTTP reason phrase.
 *
 * @param status HTTP error status.
 * @returns Client-safe error message.
 */
const getErrorMessage = (status: number): string => {
  return STATUS_CODES[status] ?? 'Internal Server Error';
};
