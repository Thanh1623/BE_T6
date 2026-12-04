import { ConfigService } from '@nestjs/config';

import { TokenService } from './token.service';

function config(values: Record<string, string | undefined>): ConfigService {
  return { get: (key: string) => values[key] } as ConfigService;
}

function service(extra: Record<string, string | undefined> = {}): TokenService {
  return new TokenService(
    config({
      AUTH_JWT_SECRET: 'test-secret',
      AUTH_ACCESS_TTL_MIN: '15',
      AUTH_REFRESH_TTL_DAYS: '30',
      ...extra,
    }),
  );
}

describe('TokenService', () => {
  it('sign/verify round-trip giữ đúng sub và role', () => {
    const svc = service();
    const token = svc.signAccessToken({ id: 'u1', role: 'admin' });
    expect(svc.verifyAccessToken(token)).toEqual({ sub: 'u1', role: 'admin' });
  });

  it('báo null khi hết hạn', () => {
    const svc = service({ AUTH_ACCESS_TTL_MIN: '-1' });
    const token = svc.signAccessToken({ id: 'u1', role: 'admin' });
    expect(svc.verifyAccessToken(token)).toBeNull();
  });

  it('báo null khi chữ ký sai (bị sửa / ký bằng secret khác)', () => {
    const svc = service();
    const otherSecretSvc = service({ AUTH_JWT_SECRET: 'other-secret' });
    const token = otherSecretSvc.signAccessToken({ id: 'u1', role: 'admin' });
    expect(svc.verifyAccessToken(token)).toBeNull();
  });

  it('báo null khi chuỗi bị sửa ký tự', () => {
    const svc = service();
    const token = svc.signAccessToken({ id: 'u1', role: 'admin' });
    const tampered = token.slice(0, -1) + (token.at(-1) === 'a' ? 'b' : 'a');
    expect(svc.verifyAccessToken(tampered)).toBeNull();
  });

  it('newOpaqueToken: hash khớp hashToken(raw), raw không lưu lại được từ hash', () => {
    const svc = service();
    const { raw, hash } = svc.newOpaqueToken();
    expect(svc.hashToken(raw)).toBe(hash);
    expect(raw).not.toBe(hash);
  });

  it('refreshExpiry: nằm sau "now" đúng khoảng AUTH_REFRESH_TTL_DAYS', () => {
    const svc = service({ AUTH_REFRESH_TTL_DAYS: '30' });
    const diffDays =
      (svc.refreshExpiry().getTime() - Date.now()) / (24 * 60 * 60 * 1000);
    expect(diffDays).toBeGreaterThan(29.9);
    expect(diffDays).toBeLessThan(30.1);
  });

  it('newFamilyId: mỗi lần gọi khác nhau (uuid)', () => {
    const svc = service();
    expect(svc.newFamilyId()).not.toBe(svc.newFamilyId());
  });
});
