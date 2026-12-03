import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient } from '@supabase/supabase-js';

import { schemaOf } from '../../common/db-schema';
import { normalizeRole } from '../constants/roles';
import type { CurrentUser } from '../interfaces/current-user.interface';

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

export type MeGateStatus = 'ok' | 'pending' | 'locked';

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
          maybeSingle(): Promise<{ data: unknown }>;
        };
      };
    };
  };
}

@Injectable()
export class AuthService {
  private anon: SbClient | null = null;
  private admin: SbClient | null = null;

  constructor(private readonly config: ConfigService) {}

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
    const { data } = await (admin as unknown as CoreDb)
      .schema(schemaOf('core'))
      .from('profiles')
      .select(
        'id, email, full_name, role, is_active, approved_at, team_id, is_team_lead, team2_id',
      )
      .eq('id', uid)
      .maybeSingle();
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
