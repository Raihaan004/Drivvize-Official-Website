import dns from 'node:dns';
import https from 'node:https';
import { neon, neonConfig } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import * as schema from './schema';

const connectionString = process.env.DATABASE_URL || '';

if (!connectionString) {
  console.warn('⚠️ DATABASE_URL is not set. Database operations will fail if called.');
}

const DNS_CACHE_TTL_MS = 60_000;
const devDnsCache = new Map<string, { ip: string; expiresAt: number }>();

function resolveViaPublicDns(hostname: string): Promise<string> {
  const cached = devDnsCache.get(hostname);
  if (cached && cached.expiresAt > Date.now()) {
    return Promise.resolve(cached.ip);
  }

  const resolver = new dns.Resolver();
  resolver.setServers(['8.8.8.8', '1.1.1.1']);

  return new Promise((resolve, reject) => {
    resolver.resolve4(hostname, (err, addresses) => {
      if (err || !addresses || addresses.length === 0) {
        reject(err || new Error(`Could not resolve ${hostname} via public DNS`));
        return;
      }
      const ip = addresses[0];
      devDnsCache.set(hostname, { ip, expiresAt: Date.now() + DNS_CACHE_TTL_MS });
      resolve(ip);
    });
  });
}

function isDnsResolutionError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const record = error as { code?: unknown; cause?: unknown };
  if (record.code === 'ENOTFOUND' || record.code === 'EAI_AGAIN') return true;
  if (record.cause) return isDnsResolutionError(record.cause);
  return false;
}

function normalizeHeaders(inputHeaders: HeadersInit | undefined, host: string): Record<string, string> {
  const out: Record<string, string> = {};
  if (inputHeaders instanceof Headers) {
    inputHeaders.forEach((value, key) => {
      out[key] = value;
    });
  } else if (Array.isArray(inputHeaders)) {
    for (const [key, value] of inputHeaders) {
      out[key] = value;
    }
  } else if (inputHeaders) {
    Object.assign(out, inputHeaders);
  }
  out.host = host;
  return out;
}

async function httpsWithResolvedIp(
  input: RequestInfo | URL,
  init: RequestInit = {},
): Promise<Response> {
  const rawUrl =
    typeof input === 'string'
      ? input
      : input instanceof URL
      ? input.toString()
      : input.url;
  const parsed = new URL(rawUrl);
  const ip = await resolveViaPublicDns(parsed.hostname);

  const method =
    init.method ?? (input instanceof Request ? input.method : 'GET');
  const rawHeaders =
    init.headers ?? (input instanceof Request ? input.headers : undefined);
  const headers = normalizeHeaders(rawHeaders, parsed.hostname);

  let bodyBuffer: Buffer | null = null;
  if (init.body !== undefined && init.body !== null) {
    bodyBuffer =
      typeof init.body === 'string'
        ? Buffer.from(init.body)
        : Buffer.from(await new Response(init.body).arrayBuffer());
    headers['content-length'] = String(bodyBuffer.length);
  }

  return new Promise((resolve, reject) => {
    const req = https.request(
      {
        host: ip,
        port: parsed.port ? Number(parsed.port) : 443,
        path: `${parsed.pathname}${parsed.search}`,
        method,
        headers,
        servername: parsed.hostname,
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on('data', (chunk: Buffer | string) => {
          chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
        });
        res.on('end', () => {
          const responseHeaders = new Headers();
          for (const [key, value] of Object.entries(res.headers)) {
            if (Array.isArray(value)) {
              for (const item of value) responseHeaders.append(key, item);
            } else if (value !== undefined) {
              responseHeaders.set(key, value);
            }
          }
          resolve(
            new Response(Buffer.concat(chunks), {
              status: res.statusCode ?? 500,
              statusText: res.statusMessage ?? '',
              headers: responseHeaders,
            }),
          );
        });
      },
    );

    req.setTimeout(9000, () => {
      req.destroy(new Error(`HTTPS request timed out for ${parsed.hostname}`));
    });
    req.on('error', reject);
    if (bodyBuffer) req.write(bodyBuffer);
    req.end();
  });
}

if (process.env.NODE_ENV === 'development') {
  neonConfig.fetchFunction = async (
    input: RequestInfo | URL,
    init?: RequestInit,
  ): Promise<Response> => {
    const requestInit: RequestInit = init?.signal
      ? init
      : { ...init, signal: AbortSignal.timeout(9000) };
    try {
      return await globalThis.fetch(input, requestInit);
    } catch (error) {
      if (isDnsResolutionError(error)) {
        return httpsWithResolvedIp(input, init);
      }
      throw error;
    }
  };
}

const client = neon(connectionString);

export const db = drizzle(client, { schema });
export { schema };

export function logQueryFallback(context: string, error: unknown): void {
  const reason = error instanceof Error ? error.message.split('\n')[0] : String(error);
  console.warn(`${context}: ${reason}`);
}
