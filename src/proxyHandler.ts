import type { Request, RequestHandler } from 'express';

import { isValidSecret } from './secret.js';

const DEFAULT_REQUEST_TIMEOUT_MS = 30000;

interface ProxyHandlerOptions {
  baseUrl: string;
  proxySecret: string | undefined;
  requestTimeoutMs?: number;
}

/**
 * Creates an Express handler that validates X-Secret, strips proxy-only headers, and forwards the request to a trusted upstream API.
 * Mount this handler on an explicit route prefix so req.url contains only the upstream path and query string.
 *
 * @param options Trusted server-side proxy configuration.
 * @returns Express middleware that proxies matching requests.
 */
export const createProxyHandler = (options: ProxyHandlerOptions): RequestHandler => {
  const baseUrl = options.baseUrl;
  const proxySecret = options.proxySecret;
  const requestTimeoutMs = options.requestTimeoutMs ?? DEFAULT_REQUEST_TIMEOUT_MS;

  return async (req, res) => {
    if (!isValidSecret(proxySecret, req.get('x-secret'))) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const targetUrl = new URL(req.url, baseUrl);

    const abortController = new AbortController();
    const timeout = setTimeout(() => abortController.abort(), requestTimeoutMs);

    const requestInit: RequestInit = {
      method: req.method,
      headers: getForwardHeaders(req.headers),
      signal: abortController.signal,
    };

    if (![ 'GET', 'HEAD' ].includes(req.method.toUpperCase())) {
      requestInit.body = getRequestBody(req);
    }

    try {
      const response = await fetch(targetUrl, requestInit);

      res.status(response.status);

      // Preserve upstream response headers except transport-specific hop-by-hop headers.
      response.headers.forEach((value, name) => {
        if (!hopByHopHeaders.has(name.toLowerCase())) {
          res.setHeader(name, value);
        }
      });

      // Express sends Buffer as raw bytes; ArrayBuffer may be treated like a plain object.
      const responseBody = Buffer.from(await response.arrayBuffer());
      res.send(responseBody);
    } catch (error) {
      console.error('Proxy request failed', error);
      res.status(502).json({ error: 'Bad Gateway' });
    } finally {
      clearTimeout(timeout);
    }
  };
};

const hopByHopHeaders = new Set([
  'connection',
  'content-encoding',
  'content-length',
  'expect',
  'host',
  'keep-alive',
  'proxy-authenticate',
  'proxy-authorization',
  'te',
  'trailer',
  'transfer-encoding',
  'upgrade',
  'x-secret',
]);

/**
 * Returns the raw request body produced by express.raw.
 * Falls back to an empty byte array if future middleware changes leave req.body in another shape.
 *
 * @param req Incoming Express request.
 * @returns Fetch-compatible request body bytes.
 */
const getRequestBody = (req: Request): Uint8Array<ArrayBuffer> => {
  return Buffer.isBuffer(req.body) ? new Uint8Array(req.body) : new Uint8Array();
};

/**
 * Builds the upstream header set by removing hop-by-hop headers and the app-only X-Secret header.
 *
 * @param requestHeaders Headers from the incoming Express request.
 * @returns Headers safe to forward to the upstream API.
 */
const getForwardHeaders = (requestHeaders: Request['headers']): Headers => {
  const headers = new Headers();

  for (const [ name, value ] of Object.entries(requestHeaders)) {
    const normalizedName = name.toLowerCase();

    if (hopByHopHeaders.has(normalizedName) || value === undefined) {
      continue;
    }

    if (Array.isArray(value)) {
      for (const item of value) {
        headers.append(name, item);
      }
    } else {
      headers.set(name, value);
    }
  }

  headers.set('accept-encoding', 'identity');

  return headers;
};
