import type { Request } from 'express';

const BEARER = /^Bearer\s+(\S+)/i;
const AUTH_COOKIE = /^sb-[^=]+-auth-token(?:\.\d+)?$/i;

/**
 * Access token from `Authorization: Bearer` (preferred) or Supabase SSR cookies.
 * Nest does not refresh sessions — expired JWT → 401.
 */
export function tokenFromRequest(req: Request): string | null {
  const header = req.headers.authorization;
  if (header) {
    const match = BEARER.exec(header);
    if (match?.[1]) return match[1];
  }

  const cookies = req.cookies as Record<string, string | undefined> | undefined;
  if (!cookies) return null;
  return tokenFromSupabaseCookies(cookies);
}

export function tokenFromSupabaseCookies(
  cookies: Record<string, string | undefined>,
): string | null {
  const chunks: { index: number; value: string }[] = [];
  let whole: string | undefined;

  for (const [name, value] of Object.entries(cookies)) {
    if (!value || !AUTH_COOKIE.test(name)) continue;
    const dot = name.lastIndexOf('.');
    const suffix = dot >= 0 ? name.slice(dot + 1) : '';
    if (/^\d+$/.test(suffix)) {
      chunks.push({ index: Number(suffix), value });
    } else {
      whole = value;
    }
  }

  const raw =
    chunks.length > 0
      ? chunks
          .sort((a, b) => a.index - b.index)
          .map((c) => c.value)
          .join('')
      : whole;
  if (!raw) return null;
  return accessTokenFromCookieValue(raw);
}

function accessTokenFromCookieValue(raw: string): string | null {
  const decoded = raw.startsWith('base64-')
    ? Buffer.from(raw.slice(7), 'base64').toString('utf8')
    : raw;
  try {
    const json = JSON.parse(decoded) as {
      access_token?: string;
      currentSession?: { access_token?: string };
    };
    return json.access_token ?? json.currentSession?.access_token ?? null;
  } catch {
    return decoded.split('.').length === 3 ? decoded : null;
  }
}
