import { ConfigService } from '@nestjs/config';
import { createClient } from '@supabase/supabase-js';
import * as bcrypt from 'bcryptjs';

import { AuthService } from './auth.service';
import { TokenService } from './token.service';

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

function fakeTokens(): TokenService {
  return new TokenService(
    config({
      AUTH_JWT_SECRET: 'test-secret',
      AUTH_ACCESS_TTL_MIN: '15',
      AUTH_REFRESH_TTL_DAYS: '30',
    }),
  );
}

function fullConfig(
  extra: Record<string, string | undefined> = {},
): ConfigService {
  return config({
    NEXT_PUBLIC_SUPABASE_URL: 'https://x.supabase.co',
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'anon',
    SUPABASE_SECRET_KEY: 'secret',
    ...extra,
  });
}

describe('AuthService', () => {
  const getClaims = jest.fn();
  const maybeSingleByTable: Record<string, jest.Mock> = {};
  const insertMock = jest.fn();
  const updateEqMock = jest.fn();

  function maybeSingleFor(table: string): jest.Mock {
    if (!maybeSingleByTable[table]) maybeSingleByTable[table] = jest.fn();
    return maybeSingleByTable[table];
  }

  beforeEach(() => {
    getClaims.mockReset();
    insertMock.mockReset().mockResolvedValue({ error: null });
    updateEqMock.mockReset().mockResolvedValue({ error: null });
    for (const k of Object.keys(maybeSingleByTable))
      delete maybeSingleByTable[k];
    createClientMock.mockReset();
    createClientMock.mockReturnValue({
      auth: { getClaims },
      schema: () => ({
        from: (table: string) => ({
          select: () => ({
            eq: () => ({ maybeSingle: maybeSingleFor(table) }),
          }),
          insert: insertMock,
          update: () => ({ eq: updateEqMock }),
        }),
      }),
    } as never);
  });

  describe('đường cũ (Supabase Auth, JWKS)', () => {
    it('returns null when env is missing', async () => {
      const service = new AuthService(config({}), fakeTokens());
      await expect(service.userFromAccessToken('tok')).resolves.toBeNull();
      expect(createClientMock).not.toHaveBeenCalled();
    });

    it('returns null when claims are invalid', async () => {
      getClaims.mockResolvedValue({ data: { claims: {} }, error: null });
      const service = new AuthService(fullConfig(), fakeTokens());
      await expect(service.userFromAccessToken('tok')).resolves.toBeNull();
    });

    it('returns null when profile is inactive', async () => {
      getClaims.mockResolvedValue({
        data: { claims: { sub: 'u1' } },
        error: null,
      });
      maybeSingleFor('profiles').mockResolvedValue({
        data: {
          id: 'u1',
          is_active: false,
          email: 'a@b.c',
          full_name: 'A',
          role: 'admin',
        },
      });
      const service = new AuthService(fullConfig(), fakeTokens());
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
      maybeSingleFor('profiles').mockResolvedValue({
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
      const service = new AuthService(fullConfig(), fakeTokens());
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

  describe('login() — đường mới (bcrypt + JWT)', () => {
    const activeProfile = {
      id: 'u1',
      email: 'a@b.c',
      full_name: 'A',
      role: 'admin',
      is_active: true,
      approved_at: '2026-01-01',
      team_id: null,
      is_team_lead: false,
      team2_id: null,
    };

    it('status invalid khi không có hồ sơ (email không tồn tại)', async () => {
      maybeSingleFor('profiles').mockResolvedValue({ data: null });
      const service = new AuthService(fullConfig(), fakeTokens());
      await expect(service.login('nobody@x.com', 'whatever')).resolves.toEqual({
        status: 'invalid',
      });
    });

    it('status invalid khi sai mật khẩu', async () => {
      maybeSingleFor('profiles').mockResolvedValue({ data: activeProfile });
      maybeSingleFor('auth_credentials').mockResolvedValue({
        data: { password_hash: bcrypt.hashSync('correct-pw', 4) },
      });
      const service = new AuthService(fullConfig(), fakeTokens());
      await expect(service.login('a@b.c', 'wrong-pw')).resolves.toEqual({
        status: 'invalid',
      });
    });

    it('status pending khi đúng mật khẩu nhưng chưa từng được duyệt', async () => {
      maybeSingleFor('profiles').mockResolvedValue({
        data: { ...activeProfile, is_active: false, approved_at: null },
      });
      maybeSingleFor('auth_credentials').mockResolvedValue({
        data: { password_hash: bcrypt.hashSync('correct-pw', 4) },
      });
      const service = new AuthService(fullConfig(), fakeTokens());
      await expect(service.login('a@b.c', 'correct-pw')).resolves.toEqual({
        status: 'pending',
      });
    });

    it('status locked khi đúng mật khẩu nhưng đã bị khoá sau khi duyệt', async () => {
      maybeSingleFor('profiles').mockResolvedValue({
        data: { ...activeProfile, is_active: false },
      });
      maybeSingleFor('auth_credentials').mockResolvedValue({
        data: { password_hash: bcrypt.hashSync('correct-pw', 4) },
      });
      const service = new AuthService(fullConfig(), fakeTokens());
      await expect(service.login('a@b.c', 'correct-pw')).resolves.toEqual({
        status: 'locked',
      });
    });

    it('status ok khi đúng mật khẩu và tài khoản đang hoạt động — cấp token', async () => {
      maybeSingleFor('profiles').mockResolvedValue({ data: activeProfile });
      maybeSingleFor('auth_credentials').mockResolvedValue({
        data: { password_hash: bcrypt.hashSync('correct-pw', 4) },
      });
      const service = new AuthService(fullConfig(), fakeTokens());
      const result = await service.login('a@b.c', 'correct-pw');
      expect(result.status).toBe('ok');
      expect(typeof result.accessToken).toBe('string');
      expect(typeof result.refreshToken).toBe('string');
      expect(result.user?.id).toBe('u1');
      // 1 lần insert refresh token + 1 lần cập nhật last_login_at
      expect(insertMock).toHaveBeenCalledTimes(1);
      expect(updateEqMock).toHaveBeenCalledTimes(1);
    });
  });

  describe('rotateRefreshToken() — xoay / phát hiện dùng lại', () => {
    it('trả null khi không tìm thấy token (hash lạ)', async () => {
      maybeSingleFor('auth_refresh_tokens').mockResolvedValue({ data: null });
      const service = new AuthService(fullConfig(), fakeTokens());
      await expect(service.rotateRefreshToken('raw-token')).resolves.toBeNull();
    });

    it('token đã revoke mà bị dùng lại → khoá cả family, trả null', async () => {
      maybeSingleFor('auth_refresh_tokens').mockResolvedValue({
        data: {
          id: 'r1',
          user_id: 'u1',
          family_id: 'f1',
          revoked_at: '2026-01-01T00:00:00Z',
          expires_at: '2099-01-01T00:00:00Z',
        },
      });
      const service = new AuthService(fullConfig(), fakeTokens());
      await expect(service.rotateRefreshToken('raw-token')).resolves.toBeNull();
      // revokeFamily() gọi update().eq('family_id', ...)
      expect(updateEqMock).toHaveBeenCalled();
    });

    it('token hợp lệ → cấp cặp mới, khoá token cũ', async () => {
      maybeSingleFor('auth_refresh_tokens').mockResolvedValue({
        data: {
          id: 'r1',
          user_id: 'u1',
          family_id: 'f1',
          revoked_at: null,
          expires_at: '2099-01-01T00:00:00Z',
        },
      });
      maybeSingleFor('profiles').mockResolvedValue({
        data: {
          id: 'u1',
          email: 'a@b.c',
          full_name: 'A',
          role: 'admin',
          is_active: true,
          approved_at: '2026-01-01',
          team_id: null,
          is_team_lead: false,
          team2_id: null,
        },
      });
      const service = new AuthService(fullConfig(), fakeTokens());
      const result = await service.rotateRefreshToken('raw-token');
      expect(result?.user.id).toBe('u1');
      expect(typeof result?.accessToken).toBe('string');
      expect(typeof result?.refreshToken).toBe('string');
      expect(insertMock).toHaveBeenCalledTimes(1);
      expect(updateEqMock).toHaveBeenCalledTimes(1); // đánh dấu token cũ revoked + replaced_by
    });
  });
});
