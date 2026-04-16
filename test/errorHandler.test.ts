import { jest } from '@jest/globals';
import type { NextFunction, Request, Response } from 'express';

import { PROXY_ERROR_HEADER, PROXY_ERROR_SOURCE } from '../src/constants.js';
import { errorHandler } from '../src/errorHandler.js';
import { createHttpError } from '../src/httpError.js';

interface MockResponse {
  headers: Record<string, string>;
  headersSent: boolean;
  json: jest.MockedFunction<(body: unknown) => MockResponse>;
  setHeader: jest.MockedFunction<(name: string, value: string) => void>;
  status: jest.MockedFunction<(status: number) => MockResponse>;
}

const createMockResponse = (headersSent = false): MockResponse => {
  const response = {
    headers: {},
    headersSent,
  } as MockResponse;

  response.json = jest.fn((): MockResponse => response);
  response.setHeader = jest.fn((name: string, value: string): void => {
    response.headers[name] = value;
  });
  response.status = jest.fn((): MockResponse => response);

  return response;
};

const callErrorHandler = (error: unknown, response: MockResponse, next: NextFunction = jest.fn()): NextFunction => {
  errorHandler(error, {} as Request, response as unknown as Response, next);

  return next;
};

describe('errorHandler', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('returns proxy-marked JSON for HttpError instances', () => {
    const response = createMockResponse();

    callErrorHandler(createHttpError(401), response);

    expect(response.setHeader).toHaveBeenCalledWith(PROXY_ERROR_HEADER, 'true');
    expect(response.status).toHaveBeenCalledWith(401);
    expect(response.json).toHaveBeenCalledWith({ error: 'Unauthorized', source: PROXY_ERROR_SOURCE });
  });

  it('uses statusCode from Express-style errors', () => {
    const response = createMockResponse();

    callErrorHandler({ statusCode: 413 }, response);

    expect(response.status).toHaveBeenCalledWith(413);
    expect(response.json).toHaveBeenCalledWith({ error: 'Payload Too Large', source: PROXY_ERROR_SOURCE });
  });

  it('falls back to 500 for non-http errors', () => {
    const response = createMockResponse();
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => undefined);

    callErrorHandler(new Error('boom'), response);

    expect(consoleSpy).toHaveBeenCalled();
    expect(response.status).toHaveBeenCalledWith(500);
    expect(response.json).toHaveBeenCalledWith({ error: 'Internal Server Error', source: PROXY_ERROR_SOURCE });
  });

  it('delegates to Express when headers were already sent', () => {
    const error = new Error('too late');
    const response = createMockResponse(true);
    const next = jest.fn();

    callErrorHandler(error, response, next);

    expect(next).toHaveBeenCalledWith(error);
    expect(response.status).not.toHaveBeenCalled();
  });
});
