import { createHttpError, HttpError } from '../src/httpError.js';

describe('HttpError', () => {
  it('stores the HTTP status and standard reason phrase', () => {
    const error = new HttpError(401);

    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe('HttpError');
    expect(error.message).toBe('Unauthorized');
    expect(error.status).toBe(401);
  });

  it('falls back to Internal Server Error for unknown status codes', () => {
    const error = new HttpError(799);

    expect(error.message).toBe('Internal Server Error');
    expect(error.status).toBe(799);
  });

  it('preserves error causes', () => {
    const cause = new Error('network failed');
    const error = createHttpError(502, { cause });

    expect(error.cause).toBe(cause);
  });
});
