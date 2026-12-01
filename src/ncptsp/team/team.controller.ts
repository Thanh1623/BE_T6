import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { Roles } from '../../common/decorators/roles.decorator';
import { EDITORS } from '../../auth/constants/access-matrix';
import { CurrentUser } from '../../auth/decorators/current-user.decorator';
import type { CurrentUser as AuthUser } from '../../auth/interfaces/current-user.interface';
import { pageQuery, PageQueryDto } from '../page-query.dto';
import { TeamService } from './team.service';
import type { TeamPagePayload } from './team.types';

@ApiTags('team')
@ApiBearerAuth('bearer')
@Controller('team')
export class TeamController {
  constructor(private readonly team: TeamService) {}

  @Get()
  @Roles(...EDITORS)
  @ApiOperation({
    summary: 'Team page',
    description:
      'BFF for Next `/team`. admin | rnd. Non-admin scoped to own team in the loader.',
  })
  list(
    @CurrentUser() user: AuthUser,
    @Query() query: PageQueryDto,
  ): Promise<TeamPagePayload> {
    return this.team.pageFor(user, pageQuery(query));
  }
}
