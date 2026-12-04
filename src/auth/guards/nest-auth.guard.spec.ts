import { UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import type { CurrentUser } from '../interfaces/current-user.interface';
import { AuthService } from '../services/auth.service';
import { NestAuthGuard } from './nest-auth.guard';

function context(req: {
  path: string;
  headers: Record<string, string | undefined>;
  cookies?: Record<string, string>;
  user?: CurrentUser;
}) {
  return {
    getHandler: () => ({}),
    getClass: () => ({}),
    switchToHttp: () => ({ getRequest: () => req }),
  } as never;
}

describe('NestAuthGuard', () => {
  const getAllAndOverride = jest.fn();
  const userFromNativeAccessToken = jest.fn();
  const reflector = { getAllAndOverride } as unknown as Reflector;
  const auth = { userFromNativeAccessToken } as unknown as AuthService;
  const guard = new NestAuthGuard(reflector, auth);

  beforeEach(() => {
    getAllAndOverride.mockReset();
    userFromNativeAccessToken.mockReset();
  });

  it('allows @Public()', async () => {
    getAllAndOverride.mockReturnValue(true);
    await expect(
      guard.canActivate(context({ path: '/api/health', headers: {} })),
    ).resolves.toBe(true);
    expect(userFromNativeAccessToken).not.toHaveBeenCalled();
  });

  it('allows swagger paths', async () => {
    getAllAndOverride.mockReturnValue(undefined);
    await expect(
      guard.canActivate(context({ path: '/api/docs', headers: {} })),
    ).resolves.toBe(true);
  });

  it('401 without token (no Bearer, no nt_at cookie)', async () => {
    getAllAndOverride.mockReturnValue(undefined);
    await expect(
      guard.canActivate(context({ path: '/api/me', headers: {}, cookies: {} })),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('reads token from nt_at cookie when no Authorization header', async () => {
    getAllAndOverride.mockReturnValue(undefined);
    userFromNativeAccessToken.mockResolvedValue(null);
    await expect(
      guard.canActivate(
        context({
          path: '/api/me',
          headers: {},
          cookies: { nt_at: 'cookie-jwt' },
        }),
      ),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    expect(userFromNativeAccessToken).toHaveBeenCalledWith('cookie-jwt');
  });

  it('attaches user when access token is valid', async () => {
    getAllAndOverride.mockReturnValue(undefined);
    const user: CurrentUser = {
      id: 'u1',
      email: 'a@b.c',
      full_name: 'A',
      role: 'admin',
      team_id: null,
      is_team_lead: false,
      team2_id: null,
    };
    userFromNativeAccessToken.mockResolvedValue(user);
    const req = {
      path: '/api/me',
      headers: { authorization: 'Bearer tok' },
      cookies: {},
    };
    await expect(guard.canActivate(context(req))).resolves.toBe(true);
    expect((req as { user?: CurrentUser }).user).toEqual(user);
  });
});
