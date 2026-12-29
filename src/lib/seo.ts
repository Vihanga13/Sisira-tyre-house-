export function getSiteUrl(): string {
  const raw = process.env.APP_URL?.trim();
  if (raw && (raw.startsWith('https://') || raw.startsWith('http://'))) {
    return raw.replace(/\/$/, '');
  }
  return 'http://localhost:3000';
}
