import { jest } from '@jest/globals';
import request from 'supertest';

import { createApp } from '../src/app.js';
import { APP_SECRET_HEADER, PROXY_ERROR_HEADER, PROXY_ERROR_SOURCE } from '../src/constants.js';

const createTestApp = (overrides: Partial<Parameters<typeof createApp>[0]> = {}): ReturnType<typeof createApp> => {
  const options: Parameters<typeof createApp>[0] = {
    appSecret: 'test-secret',
    baseUrls: {
      brevo: 'https://api.brevo.com',
    },
    bodyLimit: '1mb',
    requestTimeoutMs: 1000,
  };

  return createApp({
    ...options,
    ...overrides,
    baseUrls: {
      ...options.baseUrls,
      ...overrides.baseUrls,
    },
  });
};

describe('app', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('returns health without proxy authentication', async () => {
    await request(createTestApp()).get('/health').expect(200).expect({ status: 'ok' });
  });

  it('rejects proxy requests with a missing app secret header', async () => {
    await request(createTestApp())
      .post('/brevo/v3/smtp/email')
      .send({ subject: 'Hello' })
      .expect(401)
      .expect(PROXY_ERROR_HEADER, 'true')
      .expect({ error: 'Unauthorized', source: PROXY_ERROR_SOURCE });
  });

  it('rejects protocol-relative target URLs', async () => {
    await request(createTestApp())
      .get('/brevo//evil.test/v3/account')
      .set(APP_SECRET_HEADER, 'test-secret')
      .expect(400)
      .expect(PROXY_ERROR_HEADER, 'true')
      .expect({ error: 'Bad Request', source: PROXY_ERROR_SOURCE });
  });

  it('forwards valid proxy requests to the configured upstream base URL', async () => {
    const fetchSpy = jest.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify({ messageId: '123' }), {
      headers: { 'content-type': 'application/json', 'x-upstream': 'brevo' },
      status: 201,
    }));

    await request(createTestApp())
      .post('/brevo/v3/smtp/email?include=true')
      .set(APP_SECRET_HEADER, 'test-secret')
      .set('api-key', 'brevo-key')
      .send({ subject: 'Hello' })
      .expect(201)
      .expect('x-upstream', 'brevo')
      .expect({ messageId: '123' });

    expect(fetchSpy).toHaveBeenCalledTimes(1);

    const [ targetUrl, requestInit ] = fetchSpy.mock.calls[0] ?? [];

    expect(targetUrl).toEqual(new URL('/v3/smtp/email?include=true', 'https://api.brevo.com'));
    expect(requestInit).toEqual(expect.objectContaining({ method: 'POST' }));
    expect(requestInit?.headers).toBeInstanceOf(Headers);
    expect((requestInit?.headers as Headers).get(APP_SECRET_HEADER)).toBeNull();
    expect((requestInit?.headers as Headers).get('api-key')).toBe('brevo-key');
    expect(requestInit?.body).toBeInstanceOf(Uint8Array);
  });

  it('does not forward a body for GET requests', async () => {
    const fetchSpy = jest.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('{}', { status: 200 }));

    await request(createTestApp())
      .get('/brevo/v3/account')
      .set(APP_SECRET_HEADER, 'test-secret')
      .expect(200);

    const requestInit = fetchSpy.mock.calls[0]?.[1];

    expect(requestInit).not.toHaveProperty('body');
  });

  it('passes through upstream error responses', async () => {
    jest.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify({ message: 'upstream unavailable' }), {
      headers: { 'content-type': 'application/json' },
      status: 503,
    }));

    await request(createTestApp())
      .get('/brevo/v3/account')
      .set(APP_SECRET_HEADER, 'test-secret')
      .expect(503)
      .expect({ message: 'upstream unavailable' });
  });

  it('returns 504 when the upstream request times out', async () => {
    const abortError = new Error('aborted');
    abortError.name = 'AbortError';
    jest.spyOn(console, 'error').mockImplementation(() => undefined);

    jest.spyOn(globalThis, 'fetch').mockRejectedValue(abortError);

    await request(createTestApp())
      .get('/brevo/v3/account')
      .set(APP_SECRET_HEADER, 'test-secret')
      .expect(504)
      .expect(PROXY_ERROR_HEADER, 'true')
      .expect({ error: 'Gateway Timeout', source: PROXY_ERROR_SOURCE });
  });

  it('returns 413 when the request body exceeds the configured limit', async () => {
    await request(createTestApp({ bodyLimit: '5b' }))
      .post('/brevo/v3/smtp/email')
      .set(APP_SECRET_HEADER, 'test-secret')
      .set('content-type', 'text/plain')
      .send('too large')
      .expect(413)
      .expect(PROXY_ERROR_HEADER, 'true')
      .expect({ error: 'Payload Too Large', source: PROXY_ERROR_SOURCE });
  });
});
