import { jest } from '@jest/globals';

import type { config as Config } from '../src/config.js';

const originalEnv = process.env;

const loadConfig = async (env: NodeJS.ProcessEnv = {}): Promise<typeof Config> => {
  jest.resetModules();
  process.env = { ...env };

  const module = await import('../src/config.js');

  return module.config;
};

describe('config', () => {
  afterEach(() => {
    process.env = originalEnv;
    jest.resetModules();
  });

  it('loads defaults when optional env vars are missing', async () => {
    await expect(loadConfig({ APP_SECRET: 'secret' })).resolves.toEqual({
      appSecret: 'secret',
      baseUrls: {
        brevo: 'https://api.brevo.com',
      },
      bodyLimit: '25mb',
      port: 3000,
      requestTimeoutMs: 30000,
    });
  });

  it('loads configured optional env vars', async () => {
    await expect(loadConfig({
      APP_SECRET: 'secret',
      BODY_LIMIT: '5mb',
      PORT: '8080',
      REQUEST_TIMEOUT_MS: '15000',
    })).resolves.toEqual(expect.objectContaining({
      bodyLimit: '5mb',
      port: 8080,
      requestTimeoutMs: 15000,
    }));
  });

  it('throws when APP_SECRET is missing', async () => {
    await expect(loadConfig()).rejects.toThrow('Missing required environment variable: APP_SECRET');
  });

  it('throws when PORT is not an integer', async () => {
    await expect(loadConfig({ APP_SECRET: 'secret', PORT: 'not-a-number' })).rejects.toThrow('Environment variable PORT must be an integer from 1 to 65535');
  });

  it('throws when PORT is outside the valid range', async () => {
    await expect(loadConfig({ APP_SECRET: 'secret', PORT: '65536' })).rejects.toThrow('Environment variable PORT must be an integer from 1 to 65535');
  });

  it('throws when REQUEST_TIMEOUT_MS is not an integer', async () => {
    await expect(loadConfig({ APP_SECRET: 'secret', REQUEST_TIMEOUT_MS: 'not-a-number' })).rejects.toThrow('Environment variable REQUEST_TIMEOUT_MS must be a positive integer');
  });

  it('throws when REQUEST_TIMEOUT_MS is not positive', async () => {
    await expect(loadConfig({ APP_SECRET: 'secret', REQUEST_TIMEOUT_MS: '0' })).rejects.toThrow('Environment variable REQUEST_TIMEOUT_MS must be a positive integer');
  });

  it('throws when BODY_LIMIT is not a byte size', async () => {
    await expect(loadConfig({ APP_SECRET: 'secret', BODY_LIMIT: 'not-a-size' })).rejects.toThrow('Environment variable BODY_LIMIT must be a valid byte size');
  });
});
