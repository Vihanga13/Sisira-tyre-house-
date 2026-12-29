import crypto from 'node:crypto';
import type { User, UserRole } from '../types/index.ts';

export interface SessionRecord {
  token: string;
  userId: string;
  role: UserRole;
  expiresAt: number;
}

const SESSION_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

const globalForAuth = globalThis as unknown as {
  __sisiraSessions?: Map<string, SessionRecord>;
  __sisiraRateBuckets?: Map<string, { count: number; resetAt: number }>;
};

const sessions = (globalForAuth.__sisiraSessions ??= new Map<string, SessionRecord>());
const rateBuckets = (globalForAuth.__sisiraRateBuckets ??= new Map<
  string,
  { count: number; resetAt: number }
>());

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash?: string): boolean {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, keyHex] = storedHash.split(':');
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

export function createSession(user: Pick<User, 'id' | 'role'>): SessionRecord {
  const token = crypto.randomBytes(32).toString('hex');
  const record: SessionRecord = {
    token,
    userId: user.id,
    role: user.role,
    expiresAt: Date.now() + SESSION_TTL_MS,
  };
  sessions.set(token, record);
  return record;
}

export function getSession(token?: string): SessionRecord | null {
  if (!token) return null;
  const record = sessions.get(token);
  if (!record) return null;
  if (Date.now() > record.expiresAt) {
    sessions.delete(token);
    return null;
  }
  return record;
}

export function revokeSession(token?: string): void {
  if (token) sessions.delete(token);
}

export function extractBearerToken(req: Request): string | undefined {
  const header = req.headers.get('authorization');
  if (!header || !header.startsWith('Bearer ')) return undefined;
  return header.slice('Bearer '.length).trim();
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

export function checkRateLimit(
  req: Request,
  pathKey: string,
  maxRequests: number,
  windowMs: number
): Response | null {
  const forwarded = req.headers.get('x-forwarded-for');
  const ip = forwarded ? forwarded.split(',')[0].trim() : 'local';
  const key = `${pathKey}:${ip}`;
  const now = Date.now();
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
