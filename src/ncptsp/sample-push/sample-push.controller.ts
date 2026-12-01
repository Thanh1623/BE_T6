import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { ADMIN } from '../../auth/constants/access-matrix';
import { CurrentUser } from '../../auth/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import type { CurrentUser as AuthUser } from '../../auth/interfaces/current-user.interface';
import { pageQuery, PageQueryDto } from '../page-query.dto';
import { SamplePushService } from './sample-push.service';
import type { SamplePushPagePayload } from './sample-push.types';

@ApiTags('sample-push')
@ApiBearerAuth('bearer')
@Controller('sample-push')
export class SamplePushController {
  constructor(private readonly push: SamplePushService) {}

  @Get()
  @ApiOperation({
    summary: 'Sample push list',
    description:
      'BFF for Next `/sample-push`. Any active user; loader filters by canSeeHandoff.',
  })
  list(
    @CurrentUser() user: AuthUser,
    @Query() query: PageQueryDto,
  ): Promise<SamplePushPagePayload> {
    return this.push.pageFor(user, pageQuery(query));
  }

  @Get('overview')
  @Roles(...ADMIN)
  @ApiOperation({
    summary: 'Sample push overview',
    description: 'BFF for Next `/sample-push/overview`. admin only.',
  })
  overview(
    @CurrentUser() user: AuthUser,
    @Query() query: PageQueryDto,
  ): Promise<SamplePushPagePayload> {
    return this.push.overviewFor(user, pageQuery(query));
  }
}
