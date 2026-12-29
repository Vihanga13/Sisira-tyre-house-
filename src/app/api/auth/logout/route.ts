import { extractBearerToken, revokeSession } from '@/src/server/auth';

export async function POST(req: Request) {
  revokeSession(extractBearerToken(req));
  return Response.json({ ok: true });
}
