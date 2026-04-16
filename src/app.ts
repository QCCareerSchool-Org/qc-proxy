import express from 'express';
import helmet from 'helmet';

import { errorHandler } from './errorHandler.js';
import { createProxyHandler } from './proxyHandler.js';

interface AppOptions {
  appSecret: string;
  baseUrls: {
    brevo: string;
  };
  bodyLimit: string;
  requestTimeoutMs: number;
}

export const createApp = (options: AppOptions): express.Express => {
  const app = express();

  app.disable('x-powered-by');

  app.use(helmet());

  app.get('/health', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  app.use('/brevo', express.raw({ limit: options.bodyLimit, type: '*/*' }));
  app.use('/brevo', createProxyHandler({ appSecret: options.appSecret, baseUrl: options.baseUrls.brevo, requestTimeoutMs: options.requestTimeoutMs }));
  app.use(errorHandler);

  return app;
};
