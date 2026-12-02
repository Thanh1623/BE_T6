import { ServiceUnavailableException } from '@nestjs/common';

import { HealthController } from './health.controller';
import type { HealthService } from './health.service';

describe('HealthController', () => {
  it('liveness is ok without DB', () => {
    const health = { ready: jest.fn() } as unknown as HealthService;
    expect(new HealthController(health).getHealth()).toEqual({ status: 'ok' });
    expect(health.ready).not.toHaveBeenCalled();
  });

  it('readiness 503 when ping fails', async () => {
    const health = {
      ready: jest.fn().mockResolvedValue({ status: 'error', db: 'missing-env' }),
    } as unknown as HealthService;
    await expect(new HealthController(health).getReady()).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });
});
