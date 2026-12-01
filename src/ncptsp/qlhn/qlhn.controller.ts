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
