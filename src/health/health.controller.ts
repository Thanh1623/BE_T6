import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import { Public } from '../common/decorators/public.decorator';
import { HealthService } from './health.service';

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(private readonly health: HealthService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'Liveness (no DB)' })
  getHealth(): { status: string } {
    return { status: 'ok' };
  }

  @Public()
  @Get('ready')
  @ApiOperation({ summary: 'Readiness — ping core.sync_runs' })
  async getReady(): Promise<{ status: string }> {
    const result = await this.health.ready();
    if (result.status !== 'ok') {
      throw new ServiceUnavailableException({
        status: 'error',
        db: result.db,
      });
    }
    return { status: 'ok' };
  }
}
