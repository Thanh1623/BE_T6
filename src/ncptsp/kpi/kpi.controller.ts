import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { Roles } from '../../common/decorators/roles.decorator';
import { EDITORS } from '../../auth/constants/access-matrix';
import { CurrentUser } from '../../auth/decorators/current-user.decorator';
import type { CurrentUser as AuthUser } from '../../auth/interfaces/current-user.interface';
import { pageQuery, PageQueryDto } from '../page-query.dto';
import { KpiService } from './kpi.service';
import type { KpiPagePayload } from './kpi.types';

@ApiTags('kpi')
@ApiBearerAuth('bearer')
@Controller('kpi')
export class KpiController {
  constructor(private readonly kpi: KpiService) {}

  @Get()
  @Roles(...EDITORS)
  @ApiOperation({
    summary: 'KPI settings page',
    description: 'BFF for Next `/kpi`. admin | rnd. Log tab only for admin.',
  })
  list(
    @CurrentUser() user: AuthUser,
    @Query() query: PageQueryDto,
  ): Promise<KpiPagePayload> {
    return this.kpi.pageFor(user, pageQuery(query));
  }
}
