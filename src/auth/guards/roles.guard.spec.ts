import { ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import type { CurrentUser } from '../interfaces/current-user.interface';
import { RolesGuard } from './roles.guard';

function context(user: CurrentUser | undefined) {
  return {
    getHandler: () => ({}),
    getClass: () => ({}),
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  } as never;
}

const media: CurrentUser = {
  id: 'u1',
  email: 'a@b.c',
  full_name: 'A',
  role: 'media',
  team_id: null,
  is_team_lead: false,
  team2_id: null,
};

describe('RolesGuard', () => {
  const reflector = { getAllAndOverride: jest.fn() } as unknown as Reflector;
  const guard = new RolesGuard(reflector);

  beforeEach(() => {
    (reflector.getAllAndOverride as jest.Mock).mockReset();
  });

  it('skips public handlers', () => {
    (reflector.getAllAndOverride as jest.Mock).mockReturnValueOnce(true);
    expect(guard.canActivate(context(undefined))).toBe(true);
  });

  it('allows any authenticated user when @Roles is omitted', () => {
    (reflector.getAllAndOverride as jest.Mock)
      .mockReturnValueOnce(false)
      .mockReturnValueOnce(undefined);
    expect(guard.canActivate(context(media))).toBe(true);
  });

  it('403 when role is not in the list', () => {
    (reflector.getAllAndOverride as jest.Mock)
      .mockReturnValueOnce(false)
      .mockReturnValueOnce(['admin']);
    expect(() => guard.canActivate(context(media))).toThrow(ForbiddenException);
  });

  it('allows when role matches', () => {
    (reflector.getAllAndOverride as jest.Mock)
      .mockReturnValueOnce(false)
      .mockReturnValueOnce(['admin', 'media']);
    expect(guard.canActivate(context(media))).toBe(true);
  });
});
