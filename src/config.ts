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

const getOptionalIntegerEnv = (name: string, defaultValue: number, isValid: (value: number) => boolean, description: string): number => {
  const value = process.env[name];

  if (value === undefined) {
    return defaultValue;
  }

  const parsedValue = Number(value);

  if (!Number.isInteger(parsedValue) || !isValid(parsedValue)) {
    throw new Error(`Environment variable ${name} must be ${description}`);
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
  port: getOptionalIntegerEnv('PORT', DEFAULT_PORT, value => value >= 1 && value <= 65535, 'an integer from 1 to 65535'),
  requestTimeoutMs: getOptionalIntegerEnv('REQUEST_TIMEOUT_MS', DEFAULT_REQUEST_TIMEOUT_MS, value => value > 0, 'a positive integer'),
};
