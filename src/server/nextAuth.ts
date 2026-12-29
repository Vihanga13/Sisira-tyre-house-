import { extractBearerToken, getSession } from './auth.ts';
import { findUserById, loadStore, toPublicUser } from './store.ts';
import type { User, UserRole } from '../types/index.ts';

export function getOptionalAuthUser(req: Request): { authUser?: User; authToken?: string } {
  const token = extractBearerToken(req);
  const session = getSession(token);
  if (!session) return {};
  const store = loadStore();
  const user = findUserById(store, session.userId);
  if (!user || !user.active) return {};
  return { authUser: toPublicUser(user), authToken: token };
}

export function requireAuthUser(
  req: Request
): { authUser: User; authToken: string } | { errorResponse: Response } {
  const token = extractBearerToken(req);
  const session = getSession(token);
  if (!session || !token) {
    return {
      errorResponse: Response.json(
        { error: 'Authentication required. Please sign in.' },
        { status: 401 }
      ),
    };
  }
  const store = loadStore();
  const user = findUserById(store, session.userId);
  if (!user || !user.active) {
    return {
      errorResponse: Response.json({ error: 'Session is no longer valid.' }, { status: 401 }),
    };
  }
  return { authUser: toPublicUser(user), authToken: token };
}

export function requireRoleUser(
  req: Request,
  ...roles: UserRole[]
): { authUser: User; authToken: string } | { errorResponse: Response } {
  const auth = requireAuthUser(req);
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
