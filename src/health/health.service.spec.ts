import { ConfigService } from '@nestjs/config';
import { createClient } from '@supabase/supabase-js';

import { HealthService } from './health.service';

jest.mock('@supabase/supabase-js', () => ({
  createClient: jest.fn(),
}));

const createClientMock = createClient as jest.MockedFunction<
  typeof createClient
>;

function config(values: Record<string, string | undefined>): ConfigService {
  return { get: (key: string) => values[key] } as ConfigService;
}

describe('HealthService', () => {
  const limit = jest.fn();

  beforeEach(() => {
    limit.mockReset();
    createClientMock.mockReset();
    createClientMock.mockReturnValue({
      schema: () => ({
        from: () => ({
          select: () => ({ limit }),
        }),
      }),
    } as never);
  });

  it('errors when env is missing', async () => {
    const service = new HealthService(config({}));
    await expect(service.ready()).resolves.toEqual({
      status: 'error',
      db: 'missing-env',
    });
    expect(createClientMock).not.toHaveBeenCalled();
  });

  it('errors when Supabase ping fails', async () => {
    limit.mockResolvedValue({ error: { message: 'db down' } });
    const service = new HealthService(
      config({
        NEXT_PUBLIC_SUPABASE_URL: 'https://x.supabase.co',
        SUPABASE_SECRET_KEY: 'secret',
      }),
    );
    await expect(service.ready()).resolves.toEqual({
      status: 'error',
      db: 'db down',
    });
  });

  it('ok when ping succeeds', async () => {
    limit.mockResolvedValue({ error: null });
    const service = new HealthService(
      config({
        NEXT_PUBLIC_SUPABASE_URL: 'https://x.supabase.co',
        SUPABASE_SECRET_KEY: 'secret',
      }),
    );
    await expect(service.ready()).resolves.toEqual({ status: 'ok' });
  });
});
