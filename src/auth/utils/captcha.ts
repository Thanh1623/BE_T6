/** Xác minh Cloudflare Turnstile — giống captchaOk() ở FE register/actions.ts. Không có secret → bỏ qua (dev). */
export async function verifyTurnstile(
  secret: string | undefined,
  token: string | undefined,
): Promise<boolean> {
  if (!secret) return true;
  if (!token) return false;
  try {
    const res = await fetch(
      'https://challenges.cloudflare.com/turnstile/v0/siteverify',
      {
        method: 'POST',
        body: new URLSearchParams({ secret, response: token }),
      },
    );
    const data = (await res.json()) as { success?: boolean };
    return !!data.success;
  } catch {
    return false;
  }
}
