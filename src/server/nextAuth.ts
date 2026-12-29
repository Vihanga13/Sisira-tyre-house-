import { extractSessionToken, getSession, verifyCsrfOrigin } from './auth.ts';
import { prisma } from './db.ts';
import { mapUser } from './prismaMappers.ts';
import type { User, UserRole } from '../types/index.ts';

export async function getOptionalAuthUser(
  req: Request
): Promise<{ authUser?: User; authToken?: string; authSource?: 'bearer' | 'cookie' | 'none' }> {
  const { token, source } = extractSessionToken(req);
  const session = await getSession(token);
  if (!session) return { authSource: source };
  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    include: { addresses: true },
  });
  if (!user || !user.active) return { authSource: source };
  return { authUser: mapUser(user), authToken: token, authSource: source };
}

export async function requireAuthUser(
  req: Request
): Promise<{ authUser: User; authToken: string } | { errorResponse: Response }> {
  const { token, source } = extractSessionToken(req);
  if (source === 'cookie') {
    const csrfError = verifyCsrfOrigin(req);
    if (csrfError) return { errorResponse: csrfError };
  }

  const session = await getSession(token);
  if (!session || !token) {
    return {
      errorResponse: Response.json(
        { error: 'Authentication required. Please sign in.' },
        { status: 401 }
      ),
    };
  }
  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    include: { addresses: true },
  });
  if (!user || !user.active) {
    return {
      errorResponse: Response.json({ error: 'Session is no longer valid.' }, { status: 401 }),
    };
  }
  return { authUser: mapUser(user), authToken: token };
}

export async function requireRoleUser(
  req: Request,
  ...roles: UserRole[]
): Promise<{ authUser: User; authToken: string } | { errorResponse: Response }> {
  const auth = await requireAuthUser(req);
  if ('errorResponse' in auth) return auth;
  if (!roles.includes(auth.authUser.role)) {
    return {
      errorResponse: Response.json(
        { error: 'Insufficient permissions for this resource.' },
        { status: 403 }
      ),
    };
  }
  return auth;
}

export async function readJsonBody<T = Record<string, unknown>>(req: Request): Promise<T> {
  try {
    return (await req.json()) as T;
  } catch {
    return {} as T;
  }
}
