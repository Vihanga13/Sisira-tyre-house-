import { requireAuthUser } from '@/src/server/nextAuth';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const auth = await requireAuthUser(req);
  if ('errorResponse' in auth) return auth.errorResponse;
  return Response.json({ user: auth.authUser });
}
