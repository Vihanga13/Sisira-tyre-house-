import crypto from 'node:crypto';
import { prisma } from './db.ts';
import type { User, UserRole } from '../types/index.ts';

export const SESSION_COOKIE_NAME = 'sth_session';
const SESSION_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

export interface SessionRecord {
  token: string;
  userId: string;
  role: UserRole;
  expiresAt: number;
}

const globalForAuth = globalThis as unknown as {
  __sisiraRateBuckets?: Map<string, { count: number; resetAt: number }>;
};

const rateBuckets = (globalForAuth.__sisiraRateBuckets ??= new Map<
  string,
  { count: number; resetAt: number }
>());

export function hashSessionToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

export function safeCompareStrings(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a, 'utf8').digest();
  const hashB = crypto.createHash('sha256').update(b, 'utf8').digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash?: string | null): boolean {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, keyHex] = storedHash.split(':');
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

export async function createSession(user: Pick<User, 'id' | 'role'>): Promise<SessionRecord> {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashSessionToken(rawToken);
  const expiresAt = Date.now() + SESSION_TTL_MS;

  // Opportunistically clean up expired sessions
  await prisma.session
    .deleteMany({ where: { expiresAt: { lt: new Date() } } })
    .catch(() => {});

  await prisma.session.create({
    data: {
      tokenHash,
      userId: user.id,
      role: user.role,
      expiresAt: new Date(expiresAt),
    },
  });

  return {
    token: rawToken,
    userId: user.id,
    role: user.role,
    expiresAt,
  };
}

export async function getSession(rawToken?: string): Promise<SessionRecord | null> {
  if (!rawToken) return null;
  const tokenHash = hashSessionToken(rawToken);
  const record = await prisma.session.findUnique({ where: { tokenHash } });
  if (!record) return null;

  if (Date.now() > record.expiresAt.getTime()) {
    await prisma.session.delete({ where: { tokenHash } }).catch(() => {});
    return null;
  }

  return {
    token: rawToken,
    userId: record.userId,
    role: record.role,
    expiresAt: record.expiresAt.getTime(),
  };
}

export async function revokeSession(rawToken?: string): Promise<void> {
  if (!rawToken) return;
  const tokenHash = hashSessionToken(rawToken);
  await prisma.session.delete({ where: { tokenHash } }).catch(() => {});
}

export function extractBearerToken(req: Request): string | undefined {
  const header = req.headers.get('authorization');
  if (!header || !header.startsWith('Bearer ')) return undefined;
  return header.slice('Bearer '.length).trim();
}

export function extractCookieToken(req: Request): string | undefined {
  const cookieHeader = req.headers.get('cookie');
  if (!cookieHeader) return undefined;
  const parts = cookieHeader.split(';');
  for (const part of parts) {
    const eqIdx = part.indexOf('=');
    if (eqIdx === -1) continue;
    const name = part.slice(0, eqIdx).trim();
    if (name === SESSION_COOKIE_NAME) {
      const rawVal = part.slice(eqIdx + 1).trim();
      if (!rawVal) return undefined;
      try {
        return decodeURIComponent(rawVal);
      } catch {
        return rawVal;
      }
    }
  }
  return undefined;
}

export function extractSessionToken(req: Request): {
  token?: string;
  source: 'bearer' | 'cookie' | 'none';
} {
  const bearer = extractBearerToken(req);
  if (bearer) return { token: bearer, source: 'bearer' };
  const cookie = extractCookieToken(req);
  if (cookie) return { token: cookie, source: 'cookie' };
  return { source: 'none' };
}

export function buildSessionCookie(rawToken: string, expiresAtMs: number): string {
  const maxAge = Math.max(0, Math.floor((expiresAtMs - Date.now()) / 1000));
  const isProd = process.env.NODE_ENV === 'production';
  return `${SESSION_COOKIE_NAME}=${encodeURIComponent(rawToken)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${isProd ? '; Secure' : ''}`;
}

export function clearSessionCookie(): string {
  const isProd = process.env.NODE_ENV === 'production';
  return `${SESSION_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${isProd ? '; Secure' : ''}`;
}

export function verifyCsrfOrigin(req: Request): Response | null {
  const method = req.method.toUpperCase();
  if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
    return null;
  }

  const originHeader = req.headers.get('origin');
  if (!originHeader) {
    return Response.json(
      { error: 'CSRF validation failed: missing Origin header.' },
      { status: 403 }
    );
  }

  let parsedOrigin: string;
  try {
    parsedOrigin = new URL(originHeader).origin;
  } catch {
    return Response.json(
      { error: 'CSRF validation failed: malformed Origin header.' },
      { status: 403 }
    );
  }

  const allowedOrigins = new Set<string>();
  if (process.env.APP_URL) {
    try {
      allowedOrigins.add(new URL(process.env.APP_URL).origin);
    } catch {
      // Ignore malformed APP_URL
    }
  }

  const rawHost =
    process.env.TRUST_PROXY === 'true'
      ? req.headers.get('x-forwarded-host') || req.headers.get('host')
      : req.headers.get('host');
  const host = rawHost ? rawHost.split(',')[0].trim() : null;
  if (host) {
    const isLocal = host.startsWith('localhost') || host.startsWith('127.0.0.1');
    const proto =
      process.env.TRUST_PROXY === 'true' && req.headers.get('x-forwarded-proto')
        ? req.headers.get('x-forwarded-proto')!.split(',')[0].trim()
        : isLocal || process.env.NODE_ENV !== 'production'
          ? 'http'
          : 'https';
    allowedOrigins.add(`${proto}://${host}`);
  }

  if (!allowedOrigins.has(parsedOrigin)) {
    return Response.json(
      { error: 'CSRF validation failed: cross-origin request rejected.' },
      { status: 403 }
    );
  }

  return null;
}

export function verifyPayHereMd5Signature(params: {
  merchantId: string;
  orderId: string;
  payhereAmount: string;
  payhereCurrency: string;
  statusCode: string;
  md5sig: string;
  merchantSecret: string;
}): boolean {
  const secretHash = crypto
    .createHash('md5')
    .update(params.merchantSecret)
    .digest('hex')
    .toUpperCase();
  const localSig = crypto
    .createHash('md5')
    .update(
      `${params.merchantId}${params.orderId}${params.payhereAmount}${params.payhereCurrency}${params.statusCode}${secretHash}`
    )
    .digest('hex')
    .toUpperCase();

  const a = Buffer.from(localSig, 'utf8');
  const b = Buffer.from(params.md5sig.toUpperCase(), 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function getTrustedClientIp(req: Request): string {
  if (process.env.TRUST_PROXY === 'true') {
    const realIp = req.headers.get('x-real-ip')?.trim();
    if (realIp) return realIp;
    const forwarded = req.headers.get('x-forwarded-for');
    if (forwarded) {
      const parts = forwarded
        .split(',')
        .map((p) => p.trim())
        .filter(Boolean);
      if (parts.length > 0) return parts[parts.length - 1];
    }
  }
  return 'direct';
}

function pruneExpiredRateBuckets(now: number): void {
  if (rateBuckets.size <= 500) return;
  for (const [k, v] of rateBuckets.entries()) {
    if (now > v.resetAt) {
      rateBuckets.delete(k);
    }
  }
}

function checkInMemoryRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): Response | null {
  const now = Date.now();
  pruneExpiredRateBuckets(now);

  const bucket = rateBuckets.get(key);
  if (!bucket || now > bucket.resetAt) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return null;
  }
  if (bucket.count >= maxRequests) {
    return Response.json(
      { error: 'Too many requests. Please wait a moment and try again.' },
      { status: 429 }
    );
  }
  bucket.count += 1;
  return null;
}

/**
 * Shared atomic sliding-window rate limiter backed by Upstash Redis REST API.
 * Fails closed (503) in production if Upstash is unavailable or unconfigured
 * (unless ALLOW_IN_MEMORY_RATE_LIMIT=true is explicitly set for single-instance testing).
 */
export async function checkRateLimit(
  req: Request,
  pathKey: string,
  maxRequests: number,
  windowMs: number,
  identifier?: string
): Promise<Response | null> {
  const clientKey = identifier ? identifier : getTrustedClientIp(req);
  const key = `sth:rl:${pathKey}:${clientKey}`;

  const redisUrl = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  const isProd = process.env.NODE_ENV === 'production';
  const allowInMemoryInProd = process.env.ALLOW_IN_MEMORY_RATE_LIMIT === 'true';

  if (redisUrl && redisToken) {
    try {
      const endpoint = `${redisUrl.replace(/\/$/, '')}/pipeline`;
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${redisToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify([
          ['INCR', key],
          ['PEXPIRE', key, String(windowMs), 'NX'],
          ['PTTL', key],
        ]),
        cache: 'no-store',
      });

      if (!res.ok) {
        throw new Error(`Upstash HTTP ${res.status}`);
      }

      const results = (await res.json()) as Array<{ result?: number; error?: string }>;
      if (!Array.isArray(results) || results[0]?.error || typeof results[0]?.result !== 'number') {
        throw new Error(results?.[0]?.error || 'Invalid Upstash pipeline response');
      }

      const currentCount = results[0].result;
      const ttlMs = typeof results[2]?.result === 'number' && results[2].result > 0 ? results[2].result : windowMs;
      if (currentCount > maxRequests) {
        return Response.json(
          { error: 'Too many requests. Please wait a moment and try again.' },
          {
            status: 429,
            headers: { 'Retry-After': String(Math.ceil(ttlMs / 1000)) },
          }
        );
      }
      return null;
    } catch (err) {
      console.error('Shared rate limiter unavailable:', err instanceof Error ? err.message : err);
      if (isProd && !allowInMemoryInProd) {
        return Response.json(
          { error: 'Security rate-limit service is temporarily unavailable. Please try again shortly.' },
          { status: 503 }
        );
      }
      return checkInMemoryRateLimit(key, maxRequests, windowMs);
    }
  }

  if (isProd && !allowInMemoryInProd) {
    console.error('UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN not configured in production.');
    return Response.json(
      { error: 'Security rate-limit service is not configured.' },
      { status: 503 }
    );
  }

  return checkInMemoryRateLimit(key, maxRequests, windowMs);
}

export function isDemoLoginEnabled(): boolean {
  if (process.env.ADMIN_BOOTSTRAP_PASSCODE && process.env.ADMIN_BOOTSTRAP_PASSCODE.trim().length > 0) {
    return false;
  }
  if (process.env.NODE_ENV === 'production') {
    return process.env.ENABLE_DEMO_LOGIN === 'true';
  }
  return true;
}
