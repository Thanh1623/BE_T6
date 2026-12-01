import { UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import type { CurrentUser } from '../interfaces/current-user.interface';
import { AuthService } from '../services/auth.service';
import { SupabaseAuthGuard } from './supabase-auth.guard';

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

describe('SupabaseAuthGuard', () => {
  const getAllAndOverride = jest.fn();
  const userFromAccessToken = jest.fn();
  const reflector = { getAllAndOverride } as unknown as Reflector;
  const auth = { userFromAccessToken } as unknown as AuthService;
  const guard = new SupabaseAuthGuard(reflector, auth);

  beforeEach(() => {
    getAllAndOverride.mockReset();
    userFromAccessToken.mockReset();
  });

  it('allows @Public()', async () => {
    getAllAndOverride.mockReturnValue(true);
    await expect(
      guard.canActivate(context({ path: '/api/health', headers: {} })),
    ).resolves.toBe(true);
    expect(userFromAccessToken).not.toHaveBeenCalled();
  });

  it('allows swagger paths', async () => {
    getAllAndOverride.mockReturnValue(undefined);
    await expect(
      guard.canActivate(context({ path: '/api/docs', headers: {} })),
    ).resolves.toBe(true);
  });

  it('401 without token', async () => {
    getAllAndOverride.mockReturnValue(undefined);
    await expect(
      guard.canActivate(context({ path: '/api/me', headers: {} })),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('attaches user when JWT is valid', async () => {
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
    userFromAccessToken.mockResolvedValue(user);
    const req = {
      path: '/api/me',
      headers: { authorization: 'Bearer tok' },
      cookies: {},
    };
    await expect(guard.canActivate(context(req))).resolves.toBe(true);
    expect((req as { user?: CurrentUser }).user).toEqual(user);
  });
});
