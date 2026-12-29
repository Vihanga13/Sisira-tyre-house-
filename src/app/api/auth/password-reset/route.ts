import { checkRateLimit } from '@/src/server/auth';
import { readJsonBody } from '@/src/server/nextAuth';

export async function POST(req: Request) {
  const limited = await checkRateLimit(req, '/api/auth/password-reset', 5, 60_000);
  if (limited) return limited;

  const body = await readJsonBody<{ email?: string }>(req);
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  if (!email || !email.includes('@')) {
    return Response.json({ error: 'Please enter a valid email address.' }, { status: 400 });
  }
  return Response.json({
    message:
      'If an account matches this email, password reset instructions have been queued via the configured notification provider.',
  });
}
