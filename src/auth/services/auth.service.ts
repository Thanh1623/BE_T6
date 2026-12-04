import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient } from '@supabase/supabase-js';
import * as bcrypt from 'bcryptjs';
import { randomUUID } from 'node:crypto';

import { schemaOf } from '../../common/db-schema';
import { normalizeRole } from '../constants/roles';
import type { CurrentUser } from '../interfaces/current-user.interface';
import { TokenService } from './token.service';

interface ProfileRow {
  id: string;
  email: string;
  full_name: string;
  role: string;
  is_active: boolean | null;
  approved_at: string | null;
  team_id: string | null;
  is_team_lead: boolean | null;
  team2_id: string | null;
}

interface RefreshTokenRow {
  id: string;
  user_id: string;
  family_id: string;
  revoked_at: string | null;
  expires_at: string;
}

export type MeGateStatus = 'ok' | 'pending' | 'locked';
export type LoginStatus = 'ok' | 'pending' | 'locked' | 'invalid';

export interface LoginResult {
  status: LoginStatus;
  accessToken?: string;
  refreshToken?: string;
  user?: CurrentUser;
}

export interface RotateResult {
  user: CurrentUser;
  accessToken: string;
  refreshToken: string;
}

type SbClient = ReturnType<typeof createClient>;

/** Service-role client is untyped (custom `core` schema, no generated Database). */
interface CoreDb {
  schema(name: string): {
    from(table: string): {
      select(columns: string): {
        eq(
          column: string,
          value: string,
        ): {
          maybeSingle(): Promise<{
            data: unknown;
            error: { message: string; code?: string } | null;
          }>;
        };
      };
      insert(
        row: Record<string, unknown>,
      ): Promise<{ error: { message: string } | null }>;
      update(row: Record<string, unknown>): {
        eq(
          column: string,
          value: string,
        ): Promise<{ error: { message: string } | null }>;
      };
    };
  };
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private anon: SbClient | null = null;
  private admin: SbClient | null = null;

  constructor(
    private readonly config: ConfigService,
    private readonly tokens: TokenService,
  ) {}

  // ===== Đường cũ (Supabase Auth, JWKS) — giữ nguyên trong lúc chuyển đổi (AUTH_NATIVE=0) =====

  /**
   * Verify Supabase access token (JWKS via getClaims) and load `core.profiles`.
   * Inactive / missing profile → null (caller maps to 401, same as Next getCurrentUser).
   */
  async userFromAccessToken(token: string): Promise<CurrentUser | null> {
    const anon = this.anonClient();
    if (!anon) return null;

    const { data, error } = await anon.auth.getClaims(token);
    const uid = data?.claims?.sub;
    if (error || typeof uid !== 'string' || !uid) return null;

    const profile = await this.loadProfile(uid);
    if (!profile?.is_active) return null;

    return this.toUser(profile);
  }

  /**
   * Login gate: verify JWT even when the profile is inactive.
   * pending = never approved; locked = missing/inactive after approval (or bad token).
   */
  async gateFromAccessToken(token: string): Promise<{ status: MeGateStatus }> {
    const anon = this.anonClient();
    if (!anon) return { status: 'locked' };

    const { data, error } = await anon.auth.getClaims(token);
    const uid = data?.claims?.sub;
    if (error || typeof uid !== 'string' || !uid) return { status: 'locked' };

    const profile = await this.loadProfile(uid);
    if (!profile) return { status: 'locked' };
    if (profile.is_active) return { status: 'ok' };
    if (!profile.approved_at) return { status: 'pending' };
    return { status: 'locked' };
  }

  // ===== Đường mới (Nest tự cấp JWT + bcrypt, AUTH_NATIVE=1) =====

  /** Đăng nhập bằng email/mật khẩu — bcrypt so khớp `auth_credentials`, cấp access+refresh token mới. */
  async login(email: string, password: string): Promise<LoginResult> {
    const profile = await this.loadProfileByEmail(email.trim().toLowerCase());
    const hash = profile ? await this.loadPasswordHash(profile.id) : null;
    const ok = hash ? await bcrypt.compare(password, hash) : false;
    // Sai email hoặc sai mật khẩu → CÙNG một lỗi chung, không lộ email nào tồn tại
    if (!profile || !ok) return { status: 'invalid' };
    if (!profile.is_active)
      return { status: profile.approved_at ? 'locked' : 'pending' };

    await this.touchLastLogin(profile.id);
    const user = this.toUser(profile);
    const session = await this.issueSession(user);
    return { status: 'ok', ...session, user };
  }

  /** Verify Nest-signed access token (JWT tự ký, không gọi Supabase) rồi nạp hồ sơ còn sống. */
  async userFromNativeAccessToken(token: string): Promise<CurrentUser | null> {
    const payload = this.tokens.verifyAccessToken(token);
    if (!payload) return null;
    const profile = await this.loadProfile(payload.sub);
    if (!profile?.is_active) return null;
    return this.toUser(profile);
  }

  /** Cấp cặp access+refresh token mới cho một family mới (dùng khi login). */
  async issueSession(
    user: CurrentUser,
  ): Promise<{ accessToken: string; refreshToken: string }> {
    const familyId = this.tokens.newFamilyId();
    const { raw, hash } = this.tokens.newOpaqueToken();
    await this.insertRefreshTokenRow(randomUUID(), user.id, familyId, hash);
    return {
      accessToken: this.tokens.signAccessToken(user),
      refreshToken: raw,
    };
  }

  /**
   * Xoay refresh token: hợp lệ + chưa dùng → cấp cặp mới, khoá token cũ (replaced_by).
   * Token đã bị khoá (dùng lại / hết hạn) mà vẫn bị gửi lên → nghi bị đánh cắp, khoá CẢ family.
   */
  async rotateRefreshToken(rawToken: string): Promise<RotateResult | null> {
    const row = await this.loadRefreshTokenByHash(
      this.tokens.hashToken(rawToken),
    );
    if (!row) return null;
    if (row.revoked_at || new Date(row.expires_at) < new Date()) {
      await this.revokeFamily(row.family_id);
      return null;
    }
    const profile = await this.loadProfile(row.user_id);
    if (!profile?.is_active) {
      await this.revokeFamily(row.family_id);
      return null;
    }
    const user = this.toUser(profile);
    const next = this.tokens.newOpaqueToken();
    const newId = randomUUID();
    const inserted = await this.insertRefreshTokenRow(
      newId,
      user.id,
      row.family_id,
      next.hash,
    );
    if (!inserted) return null;
    await this.markRevoked(row.id, newId);
    return {
      user,
      accessToken: this.tokens.signAccessToken(user),
      refreshToken: next.raw,
    };
  }

  /** Đăng xuất phiên hiện tại: khoá đúng family của refresh token được gửi lên. */
  async logout(rawRefreshToken: string): Promise<void> {
    const row = await this.loadRefreshTokenByHash(
      this.tokens.hashToken(rawRefreshToken),
    );
    if (row) await this.revokeFamily(row.family_id);
  }

  /** Đăng xuất mọi thiết bị: khoá mọi family của user (xem src/app/(dash)/account/actions.ts signOutEverywhere). */
  async revokeAllForUser(userId: string): Promise<void> {
    const admin = this.adminClient();
    if (!admin) return;
    await (admin as unknown as CoreDb)
      .schema(schemaOf('core'))
      .from('auth_refresh_tokens')
      .update({ revoked_at: new Date().toISOString() })
      .eq('user_id', userId);
  }

  private async revokeFamily(familyId: string): Promise<void> {
    const admin = this.adminClient();
    if (!admin) return;
    await (admin as unknown as CoreDb)
      .schema(schemaOf('core'))
      .from('auth_refresh_tokens')
      .update({ revoked_at: new Date().toISOString() })
      .eq('family_id', familyId);
  }

  private async insertRefreshTokenRow(
    id: string,
    userId: string,
    familyId: string,
    tokenHash: string,
  ): Promise<boolean> {
    const admin = this.adminClient();
    if (!admin) return false;
    const { error } = await (admin as unknown as CoreDb)
      .schema(schemaOf('core'))
      .from('auth_refresh_tokens')
      .insert({
        id,
        user_id: userId,
        family_id: familyId,
        token_hash: tokenHash,
        expires_at: this.tokens.refreshExpiry().toISOString(),
      });
    return !error;
  }

  private async markRevoked(id: string, replacedBy: string): Promise<void> {
    const admin = this.adminClient();
    if (!admin) return;
    await (admin as unknown as CoreDb)
      .schema(schemaOf('core'))
      .from('auth_refresh_tokens')
      .update({ revoked_at: new Date().toISOString(), replaced_by: replacedBy })
      .eq('id', id);
  }

  private async loadRefreshTokenByHash(
    hash: string,
  ): Promise<RefreshTokenRow | null> {
    const admin = this.adminClient();
    if (!admin) return null;
    const { data, error } = await (admin as unknown as CoreDb)
      .schema(schemaOf('core'))
      .from('auth_refresh_tokens')
      .select('id, user_id, family_id, revoked_at, expires_at')
      .eq('token_hash', hash)
      .maybeSingle();
    if (error) this.logger.error(`loadRefreshTokenByHash: ${error.message}`);
    return parseRefreshRow(data);
  }

  private async loadPasswordHash(userId: string): Promise<string | null> {
    const admin = this.adminClient();
    if (!admin) return null;
    const { data, error } = await (admin as unknown as CoreDb)
      .schema(schemaOf('core'))
      .from('auth_credentials')
      .select('password_hash')
      .eq('user_id', userId)
      .maybeSingle();
    if (error) this.logger.error(`loadPasswordHash: ${error.message}`);
    if (!data || typeof data !== 'object') return null;
    const hash = (data as Record<string, unknown>).password_hash;
    return typeof hash === 'string' ? hash : null;
  }

  private async touchLastLogin(userId: string): Promise<void> {
    const admin = this.adminClient();
    if (!admin) return;
    const { error } = await (admin as unknown as CoreDb)
      .schema(schemaOf('core'))
      .from('profiles')
      .update({ last_login_at: new Date().toISOString() })
      .eq('id', userId);
    if (error) this.logger.error(`touchLastLogin: ${error.message}`);
  }

  private async loadProfileByEmail(email: string): Promise<ProfileRow | null> {
    const admin = this.adminClient();
    if (!admin) return null;
    const { data, error } = await (admin as unknown as CoreDb)
      .schema(schemaOf('core'))
      .from('profiles')
      .select(
        'id, email, full_name, role, is_active, approved_at, team_id, is_team_lead, team2_id',
      )
      .eq('email', email)
      .maybeSingle();
    if (error) this.logger.error(`loadProfileByEmail: ${error.message}`);
    return parseProfile(data);
  }

  // ===== Chung cho cả hai đường =====

  private toUser(profile: ProfileRow): CurrentUser {
    return {
      id: profile.id,
      email: profile.email,
      full_name: profile.full_name,
      role: normalizeRole(profile.role),
      team_id: profile.team_id ?? null,
      is_team_lead: !!profile.is_team_lead,
      team2_id: profile.team2_id ?? null,
    };
  }

  private anonClient(): SbClient | null {
    if (this.anon) return this.anon;
    const url = this.config.get<string>('NEXT_PUBLIC_SUPABASE_URL');
    const key = this.config.get<string>('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY');
    if (!url || !key) return null;
    this.anon = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    return this.anon;
  }

  private adminClient(): SbClient | null {
    if (this.admin) return this.admin;
    const url = this.config.get<string>('NEXT_PUBLIC_SUPABASE_URL');
    const key = this.config.get<string>('SUPABASE_SECRET_KEY');
    if (!url || !key) return null;
    this.admin = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    return this.admin;
  }

  private async loadProfile(uid: string): Promise<ProfileRow | null> {
    const admin = this.adminClient();
    if (!admin) return null;
    const { data, error } = await (admin as unknown as CoreDb)
      .schema(schemaOf('core'))
      .from('profiles')
      .select(
        'id, email, full_name, role, is_active, approved_at, team_id, is_team_lead, team2_id',
      )
      .eq('id', uid)
      .maybeSingle();
    if (error) this.logger.error(`loadProfile: ${error.message}`);
    return parseProfile(data);
  }
}

function parseProfile(data: unknown): ProfileRow | null {
  if (!data || typeof data !== 'object') return null;
  const row = data as Record<string, unknown>;
  if (typeof row.id !== 'string') return null;
  return {
    id: row.id,
    email: typeof row.email === 'string' ? row.email : '',
    full_name: typeof row.full_name === 'string' ? row.full_name : '',
    role: typeof row.role === 'string' ? row.role : '',
    is_active: row.is_active === true,
    approved_at: typeof row.approved_at === 'string' ? row.approved_at : null,
    team_id: typeof row.team_id === 'string' ? row.team_id : null,
    is_team_lead: row.is_team_lead === true,
    team2_id: typeof row.team2_id === 'string' ? row.team2_id : null,
  };
}

function parseRefreshRow(data: unknown): RefreshTokenRow | null {
  if (!data || typeof data !== 'object') return null;
  const row = data as Record<string, unknown>;
  if (
    typeof row.id !== 'string' ||
    typeof row.user_id !== 'string' ||
    typeof row.family_id !== 'string' ||
    typeof row.expires_at !== 'string'
  ) {
    return null;
  }
  return {
    id: row.id,
    user_id: row.user_id,
    family_id: row.family_id,
    revoked_at: typeof row.revoked_at === 'string' ? row.revoked_at : null,
    expires_at: row.expires_at,
  };
}
