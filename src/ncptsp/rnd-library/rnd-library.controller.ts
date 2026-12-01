import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { SPU_READ } from '../../auth/constants/access-matrix';
import { CurrentUser } from '../../auth/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import type { CurrentUser as AuthUser } from '../../auth/interfaces/current-user.interface';
import { pageQuery, PageQueryDto } from '../page-query.dto';
import { RndLibraryService } from './rnd-library.service';
import type { RndLibraryPagePayload } from './rnd-library.types';

@ApiTags('rnd-library')
@ApiBearerAuth('bearer')
@Controller('rnd-library')
export class RndLibraryController {
  constructor(private readonly library: RndLibraryService) {}

  @Get()
  @Roles(...SPU_READ)
  @ApiOperation({
    summary: 'R&D video library',
    description: 'BFF for Next `/rnd-library`. admin | rnd | media.',
  })
  list(
    @CurrentUser() user: AuthUser,
    @Query() query: PageQueryDto,
  ): Promise<RndLibraryPagePayload> {
    return this.library.pageFor(user, pageQuery(query));
  }
}
