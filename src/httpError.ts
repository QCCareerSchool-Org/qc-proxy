import { STATUS_CODES } from 'node:http';

export class HttpError extends Error {
  public readonly status: number;

  public constructor(status: number, options?: ErrorOptions) {
    super(STATUS_CODES[status] ?? 'Internal Server Error', options);
    this.name = 'HttpError';
    this.status = status;
  }
}

export const createHttpError = (status: number, options?: ErrorOptions): HttpError => {
  return new HttpError(status, options);
};
