import assert from 'node:assert/strict';
import test from 'node:test';
import { checkRateLimit, verifyCsrfOrigin } from './auth.ts';
import { POST as payhereNotifyPost } from '../app/api/payments/payhere/notify/route.ts';

test('checkRateLimit enforces shared Upstash Redis limits across independent requests', async () => {
  const prevUrl = process.env.UPSTASH_REDIS_REST_URL;
  const prevToken = process.env.UPSTASH_REDIS_REST_TOKEN;
  const prevNodeEnv = process.env.NODE_ENV;
  const origFetch = globalThis.fetch;

  const redisCounts = new Map<string, number>();

  process.env.UPSTASH_REDIS_REST_URL = 'https://mock-upstash.example';
  process.env.UPSTASH_REDIS_REST_TOKEN = 'mock-token';
  (process.env as Record<string, string | undefined>).NODE_ENV = 'production';

  globalThis.fetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
    const cmds = JSON.parse(String(init?.body || '[]')) as Array<string[]>;
    const key = cmds[0][1];
    const next = (redisCounts.get(key) ?? 0) + 1;
    redisCounts.set(key, next);
    return new Response(
      JSON.stringify([{ result: next }, { result: 1 }, { result: 60000 }]),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  }) as typeof fetch;

  try {
    const req = new Request('http://localhost:3000/api/auth/login', { method: 'POST' });
    const r1 = await checkRateLimit(req, '/api/auth/login', 2, 60_000, 'user@example.com');
    const r2 = await checkRateLimit(req, '/api/auth/login', 2, 60_000, 'user@example.com');
    const r3 = await checkRateLimit(req, '/api/auth/login', 2, 60_000, 'user@example.com');

    assert.equal(r1, null);
    assert.equal(r2, null);
    assert.ok(r3 instanceof Response);
    assert.equal(r3.status, 429);
    assert.equal(r3.headers.get('retry-after'), '60');
  } finally {
    globalThis.fetch = origFetch;
    process.env.UPSTASH_REDIS_REST_URL = prevUrl;
    process.env.UPSTASH_REDIS_REST_TOKEN = prevToken;
    (process.env as Record<string, string | undefined>).NODE_ENV = prevNodeEnv;
  }
});

test('checkRateLimit fails closed (503) in production when Upstash service fails', async () => {
  const prevUrl = process.env.UPSTASH_REDIS_REST_URL;
  const prevToken = process.env.UPSTASH_REDIS_REST_TOKEN;
  const prevNodeEnv = process.env.NODE_ENV;
  const prevAllow = process.env.ALLOW_IN_MEMORY_RATE_LIMIT;
  const origFetch = globalThis.fetch;

  process.env.UPSTASH_REDIS_REST_URL = 'https://mock-upstash.example';
  process.env.UPSTASH_REDIS_REST_TOKEN = 'mock-token';
  process.env.ALLOW_IN_MEMORY_RATE_LIMIT = 'false';
  (process.env as Record<string, string | undefined>).NODE_ENV = 'production';

  globalThis.fetch = (async () => {
    throw new Error('Redis connection refused');
  }) as typeof fetch;

  try {
    const req = new Request('http://localhost:3000/api/auth/login', { method: 'POST' });
    const res = await checkRateLimit(req, '/api/auth/login', 10, 60_000, 'fail@example.com');
    assert.ok(res instanceof Response);
    assert.equal(res.status, 503);
  } finally {
    globalThis.fetch = origFetch;
    process.env.UPSTASH_REDIS_REST_URL = prevUrl;
    process.env.UPSTASH_REDIS_REST_TOKEN = prevToken;
    process.env.ALLOW_IN_MEMORY_RATE_LIMIT = prevAllow;
    (process.env as Record<string, string | undefined>).NODE_ENV = prevNodeEnv;
  }
});

test('verifyCsrfOrigin rejects missing/invalid origins and allows legitimate same-origin requests', () => {
  const missingOrigin = new Request('http://localhost:3000/api/account/profile', {
    method: 'PUT',
    headers: { host: 'localhost:3000' },
  });
  assert.equal(verifyCsrfOrigin(missingOrigin)?.status, 403);

  const evilOrigin = new Request('http://localhost:3000/api/account/profile', {
    method: 'PUT',
    headers: { host: 'localhost:3000', origin: 'https://evil.example' },
  });
  assert.equal(verifyCsrfOrigin(evilOrigin)?.status, 403);

  const validOrigin = new Request('http://localhost:3000/api/account/profile', {
    method: 'PUT',
    headers: { host: 'localhost:3000', origin: 'http://localhost:3000' },
  });
  assert.equal(verifyCsrfOrigin(validOrigin), null);
});

test('PayHere webhook route is excluded from browser Origin checks', async () => {
  const req = new Request('http://localhost:3000/api/payments/payhere/notify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({}),
  });
  const res = await payhereNotifyPost(req);
  // Returns 503 (unconfigured) or 400 (missing params), never 403 CSRF
  assert.notEqual(res.status, 403);
});
