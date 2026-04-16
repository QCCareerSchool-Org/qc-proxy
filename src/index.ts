import express from 'express';
import helmet from 'helmet';

import { createProxyHandler } from './proxyHandler.js';

const BREVO_BASE_URL = 'https://api.brevo.com';
const PORT = Number(process.env.PORT ?? 3000);
const BODY_LIMIT = process.env.BODY_LIMIT ?? '25mb';
const REQUEST_TIMEOUT_MS = Number(process.env.REQUEST_TIMEOUT_MS ?? 30000);
const appSecret = process.env.APP_SECRET;

const app = express();

app.disable('x-powered-by');

app.use(helmet());
app.use(express.raw({ limit: BODY_LIMIT, type: '*/*' }));
app.use('/brevo', createProxyHandler({ baseUrl: BREVO_BASE_URL, proxySecret: appSecret, requestTimeoutMs: REQUEST_TIMEOUT_MS }));

app.listen(PORT, () => {
  console.log(`Proxy listening on port ${PORT}`);
});
