import type { Request } from 'express';

import {
  tokenFromRequest,
  tokenFromSupabaseCookies,
} from './token-from-request';

const jwt = 'aaa.bbb.ccc';

describe('tokenFromRequest', () => {
  it('reads Bearer header', () => {
    const req = {
      headers: { authorization: `Bearer ${jwt}` },
      cookies: {},
    } as Request;
    expect(tokenFromRequest(req)).toBe(jwt);
  });

  it('returns null when missing', () => {
    const req = { headers: {}, cookies: {} } as Request;
    expect(tokenFromRequest(req)).toBeNull();
  });

  it('parses JSON supabase cookie', () => {
    expect(
      tokenFromSupabaseCookies({
        'sb-abcd-auth-token': JSON.stringify({ access_token: jwt }),
      }),
    ).toBe(jwt);
  });

  it('parses base64- cookie and chunked cookies', () => {
    const payload = JSON.stringify({ access_token: jwt });
    const encoded = `base64-${Buffer.from(payload).toString('base64')}`;
    expect(tokenFromSupabaseCookies({ 'sb-abcd-auth-token': encoded })).toBe(
      jwt,
    );

    const mid = Math.ceil(payload.length / 2);
    expect(
      tokenFromSupabaseCookies({
        'sb-abcd-auth-token.0': payload.slice(0, mid),
        'sb-abcd-auth-token.1': payload.slice(mid),
      }),
    ).toBe(jwt);
  });
});
