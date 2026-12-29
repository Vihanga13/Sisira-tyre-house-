import {
  clearSessionCookie,
  extractSessionToken,
  revokeSession,
  verifyCsrfOrigin,
} from '@/src/server/auth';

export async function POST(req: Request) {
  const { token, source } = extractSessionToken(req);
  if (source === 'cookie') {
    const csrfError = verifyCsrfOrigin(req);
    if (csrfError) return csrfError;
  }
  await revokeSession(token);
  return Response.json(
    { ok: true },
    {
      headers: {
        'Set-Cookie': clearSessionCookie(),
      },
    }
  );
}
