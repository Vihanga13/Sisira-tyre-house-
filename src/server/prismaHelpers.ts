import crypto from 'node:crypto';
import { Prisma } from '@prisma/client';

export function createId(prefix: string): string {
  return `${prefix}-${crypto.randomBytes(5).toString('hex')}`;
}

export function generateOrderNumber(existingCount: number): string {
  const year = new Date().getFullYear();
  const seq = 1005 + existingCount;
  const suffix = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `STH-${year}-${seq}-${suffix}`;
}

export function hasConfiguredAdminPasscode(): boolean {
  return Boolean(
    process.env.ADMIN_BOOTSTRAP_PASSCODE && process.env.ADMIN_BOOTSTRAP_PASSCODE.trim().length > 0
  );
}

export function handlePrismaError(err: unknown, fallback = 'Database operation failed.'): Response {
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      return Response.json(
        { error: 'A record with this unique identifier already exists.' },
        { status: 409 }
      );
    }
    if (err.code === 'P2003') {
      return Response.json(
        { error: 'Cannot complete operation because referenced records exist or are missing.' },
        { status: 409 }
      );
    }
    if (err.code === 'P2025') {
      return Response.json({ error: 'Requested record was not found.' }, { status: 404 });
    }
  }
  console.error('Database route error:', err instanceof Error ? err.message : err);
  return Response.json({ error: fallback }, { status: 500 });
}
