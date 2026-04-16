import bytes from 'bytes';

const DEFAULT_PORT = 3000;
const DEFAULT_BODY_LIMIT = '25mb';
const DEFAULT_REQUEST_TIMEOUT_MS = 30000;

const getRequiredEnv = (name: string): string => {
  const value = process.env[name];

  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
};

const getOptionalNumberEnv = (name: string, defaultValue: number): number => {
  const value = process.env[name];

  if (value === undefined) {
    return defaultValue;
  }

  const parsedValue = Number(value);

  if (!Number.isFinite(parsedValue)) {
    throw new Error(`Environment variable ${name} must be a finite number`);
  }

  return parsedValue;
};

const getOptionalByteSizeEnv = (name: string, defaultValue: string): string => {
  const value = process.env[name] ?? defaultValue;

  if (bytes.parse(value) === null) {
    throw new Error(`Environment variable ${name} must be a valid byte size`);
  }

  return value;
};

export const config = {
  appSecret: getRequiredEnv('APP_SECRET'),
  baseUrls: {
    brevo: 'https://api.brevo.com',
  },
  bodyLimit: getOptionalByteSizeEnv('BODY_LIMIT', DEFAULT_BODY_LIMIT),
  port: getOptionalNumberEnv('PORT', DEFAULT_PORT),
  requestTimeoutMs: getOptionalNumberEnv('REQUEST_TIMEOUT_MS', DEFAULT_REQUEST_TIMEOUT_MS),
};
