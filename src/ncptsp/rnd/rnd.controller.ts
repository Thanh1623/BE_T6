import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import {
  EDITORS,
  KANBAN_READ,
  SPU_READ,
} from '../../auth/constants/access-matrix';
import { CurrentUser } from '../../auth/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import type { CurrentUser as AuthUser } from '../../auth/interfaces/current-user.interface';
import { pageQuery, PageQueryDto } from '../page-query.dto';
import { RndService } from './rnd.service';
import type { RndPagePayload } from './rnd.types';

@ApiTags('rnd')
@ApiBearerAuth('bearer')
@Controller('rnd')
export class RndController {
  constructor(private readonly rnd: RndService) {}

  @Get('stats')
  @Roles(...EDITORS)
  @ApiOperation({ summary: 'R&D stats', description: 'BFF for Next `/rnd/stats`.' })
  stats(
    @CurrentUser() user: AuthUser,
    @Query() query: PageQueryDto,
  ): Promise<RndPagePayload> {
    return this.rnd.statsFor(user, pageQuery(query));
  }

  @Get('test-codes')
  @Roles(...SPU_READ)
  @ApiOperation({
    summary: 'R&D test codes',
    description: 'BFF for Next `/rnd/test-codes`. Create stays on Next.',
  })
  testCodes(
    @CurrentUser() user: AuthUser,
    @Query() query: PageQueryDto,
  ): Promise<RndPagePayload> {
    return this.rnd.testCodesFor(user, pageQuery(query));
  }

  @Get('settings')
  @Roles(...EDITORS)
  @ApiOperation({
    summary: 'R&D settings',
    description: 'BFF for Next `/rnd/settings`. Writes stay on Next.',
  })
  settings(
    @CurrentUser() user: AuthUser,
    @Query() query: PageQueryDto,
  ): Promise<RndPagePayload> {
    return this.rnd.settingsFor(user, pageQuery(query));
  }

  @Get('new')
  @Roles(...EDITORS)
  @ApiOperation({
    summary: 'R&D new form data',
    description: 'BFF for Next `/rnd/new`. Create stays on Next.',
  })
  neu(
    @CurrentUser() user: AuthUser,
    @Query() query: PageQueryDto,
  ): Promise<RndPagePayload> {
    return this.rnd.newFor(user, pageQuery(query));
  }

  @Get('workspace')
  @ApiOperation({
    summary: 'R&D workspace tables',
    description:
      'BFF for Next `/rnd` grids + `/api/rnd/workspace`. keys=collection,approved,…',
  })
  workspace(
    @CurrentUser() user: AuthUser,
    @Query() query: PageQueryDto,
  ): Promise<RndPagePayload> {
    return this.rnd.workspaceFor(user, pageQuery(query));
  }

  @Get('dashboard')
  @ApiOperation({
    summary: 'R&D dashboard',
    description: 'BFF for Next `/rnd/dashboard`. Any active user.',
  })
  dashboard(
    @CurrentUser() user: AuthUser,
    @Query() query: PageQueryDto,
  ): Promise<RndPagePayload> {
    return this.rnd.dashboardFor(user, pageQuery(query));
  }

  @Get('milestone')
  @ApiOperation({
    summary: 'R&D milestone drill-down',
    description: 'BFF for Next `/rnd/milestone`.',
  })
  milestone(
    @CurrentUser() user: AuthUser,
    @Query() query: PageQueryDto,
  ): Promise<RndPagePayload> {
    return this.rnd.milestoneFor(user, pageQuery(query));
  }

  @Get('kanban')
  @Roles(...KANBAN_READ)
  @ApiOperation({
    summary: 'R&D kanban',
    description: 'BFF for Next `/rnd/kanban`.',
  })
  kanban(
    @CurrentUser() user: AuthUser,
    @Query() query: PageQueryDto,
  ): Promise<RndPagePayload> {
    return this.rnd.kanbanFor(user, pageQuery(query));
  }

  @Get('detail')
  @ApiOperation({
    summary: 'R&D product detail',
    description: 'BFF for Next `/rnd/[id]`. Query id=uuid. Mutations stay on Next.',
  })
  detail(
    @CurrentUser() user: AuthUser,
    @Query() query: PageQueryDto,
  ): Promise<RndPagePayload> {
    return this.rnd.detailFor(user, pageQuery(query));
  }
}
