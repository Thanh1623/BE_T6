import { ConfigService } from '@nestjs/config';
import { createClient } from '@supabase/supabase-js';

import { AuthService } from './auth.service';

jest.mock('@supabase/supabase-js', () => ({
  createClient: jest.fn(),
}));

const createClientMock = createClient as jest.MockedFunction<
  typeof createClient
>;

function config(values: Record<string, string | undefined>): ConfigService {
  return {
    get: (key: string) => values[key],
  } as ConfigService;
}

describe('AuthService', () => {
  const getClaims = jest.fn();
  const maybeSingle = jest.fn();

  beforeEach(() => {
    getClaims.mockReset();
    maybeSingle.mockReset();
    createClientMock.mockReset();
    createClientMock.mockReturnValue({
      auth: { getClaims },
      schema: () => ({
        from: () => ({
          select: () => ({
            eq: () => ({ maybeSingle }),
          }),
        }),
      }),
    } as never);
  });

  it('returns null when env is missing', async () => {
    const service = new AuthService(config({}));
    await expect(service.userFromAccessToken('tok')).resolves.toBeNull();
    expect(createClientMock).not.toHaveBeenCalled();
  });

  it('returns null when claims are invalid', async () => {
    getClaims.mockResolvedValue({ data: { claims: {} }, error: null });
    const service = new AuthService(
      config({
        NEXT_PUBLIC_SUPABASE_URL: 'https://x.supabase.co',
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'anon',
        SUPABASE_SECRET_KEY: 'secret',
      }),
    );
    await expect(service.userFromAccessToken('tok')).resolves.toBeNull();
  });

  it('returns null when profile is inactive', async () => {
    getClaims.mockResolvedValue({
      data: { claims: { sub: 'u1' } },
      error: null,
    });
    maybeSingle.mockResolvedValue({
      data: {
        id: 'u1',
        is_active: false,
        email: 'a@b.c',
        full_name: 'A',
        role: 'admin',
      },
    });
    const service = new AuthService(
      config({
        NEXT_PUBLIC_SUPABASE_URL: 'https://x.supabase.co',
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'anon',
        SUPABASE_SECRET_KEY: 'secret',
      }),
    );
    await expect(service.userFromAccessToken('tok')).resolves.toBeNull();
    await expect(service.gateFromAccessToken('tok')).resolves.toEqual({
      status: 'pending',
    });
  });

  it('maps an active profile and normalizes saobien', async () => {
    getClaims.mockResolvedValue({
      data: { claims: { sub: 'u1' } },
      error: null,
    });
    maybeSingle.mockResolvedValue({
      data: {
        id: 'u1',
        email: 'a@b.c',
        full_name: 'A',
        role: 'saobien',
        is_active: true,
        team_id: 't1',
        is_team_lead: true,
        team2_id: null,
      },
    });
    const service = new AuthService(
      config({
        NEXT_PUBLIC_SUPABASE_URL: 'https://x.supabase.co',
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'anon',
        SUPABASE_SECRET_KEY: 'secret',
      }),
    );
    await expect(service.userFromAccessToken('tok')).resolves.toEqual({
      id: 'u1',
      email: 'a@b.c',
      full_name: 'A',
      role: 'rnd',
      team_id: 't1',
      is_team_lead: true,
      team2_id: null,
    });
  });
});
