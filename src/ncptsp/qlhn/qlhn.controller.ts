import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { CurrentUser } from '../../auth/decorators/current-user.decorator';
import type { CurrentUser as AuthUser } from '../../auth/interfaces/current-user.interface';
import { pageQuery, PageQueryDto } from '../page-query.dto';
import { QlhnService } from './qlhn.service';
import type { QlhnPagePayload } from './qlhn.types';

@ApiTags('qlhn')
@ApiBearerAuth('bearer')
@Controller('qlhn')
export class QlhnController {
  constructor(private readonly qlhn: QlhnService) {}

  @Get('lines')
  @ApiOperation({
    summary: 'QLHH order lines',
    description: 'DS đơn hàng for Next `/qlhn` detail tab. Loaded after the dashboard payload.',
  })
  lines(
    @CurrentUser() user: AuthUser,
    @Query() query: PageQueryDto,
  ): Promise<unknown[]> {
    return this.qlhn.linesFor(user, pageQuery(query));
  }

  @Get('warm')
  @ApiOperation({
    summary: 'Warm QLHH team cache',
    description: 'Runs the team report and caches it. Returns `{ ok: true }` without the payload.',
  })
  warm(
    @CurrentUser() user: AuthUser,
    @Query() query: PageQueryDto,
  ): Promise<{ ok: true }> {
    return this.qlhn.warmFor(user, pageQuery(query));
  }

  @Get()
  @ApiOperation({
    summary: 'QLHH team report',
    description:
      'BFF for Next `/qlhn`. admin or team lead (own team). Cost only for admin.',
  })
  list(
    @CurrentUser() user: AuthUser,
    @Query() query: PageQueryDto,
  ): Promise<QlhnPagePayload> {
    return this.qlhn.pageFor(user, pageQuery(query));
  }
}
