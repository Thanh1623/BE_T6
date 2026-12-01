import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { Roles } from '../../common/decorators/roles.decorator';
import { SPU_READ } from '../../auth/constants/access-matrix';
import { CurrentUser } from '../../auth/decorators/current-user.decorator';
import type { CurrentUser as AuthUser } from '../../auth/interfaces/current-user.interface';
import { pageQuery, PageQueryDto } from '../page-query.dto';
import { SpuService } from './spu.service';
import type { SpuPagePayload } from './spu.types';

@ApiTags('spu')
@ApiBearerAuth('bearer')
@Controller('spu')
export class SpuController {
  constructor(private readonly spu: SpuService) {}

  @Get()
  @Roles(...SPU_READ)
  @ApiOperation({
    summary: 'SPU tracking page',
    description:
      'BFF for Next `/spu`. Same searchParams as the page. admin | rnd | media.',
  })
  list(
    @CurrentUser() user: AuthUser,
    @Query() query: PageQueryDto,
  ): Promise<SpuPagePayload> {
    return this.spu.pageFor(user, pageQuery(query));
  }
}
