import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient } from '@supabase/supabase-js';

import { schemaOf } from '../common/db-schema';

export type ReadyResult =
  | { status: 'ok' }
  | { status: 'error'; db: string };

interface CorePing {
  schema(name: string): {
    from(table: string): {
      select(columns: string): {
        limit(n: number): Promise<{ error: { message: string } | null }>;
      };
    };
  };
}

@Injectable()
export class HealthService {
  constructor(private readonly config: ConfigService) {}

  /** Cheap DB ping — not a substitute for page parity. */
  async ready(): Promise<ReadyResult> {
    const url = this.config.get<string>('NEXT_PUBLIC_SUPABASE_URL');
    const key = this.config.get<string>('SUPABASE_SECRET_KEY');
    if (!url || !key) return { status: 'error', db: 'missing-env' };

    const client = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { error } = await (client as unknown as CorePing)
      .schema(schemaOf('core'))
      .from('sync_runs')
      .select('id')
      .limit(1);
    if (error) return { status: 'error', db: error.message };
    return { status: 'ok' };
  }
}
