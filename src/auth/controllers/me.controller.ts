import { Controller, Get } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { Roles } from '../../common/decorators/roles.decorator';
import { ADMIN } from '../constants/access-matrix';
import { CurrentUser } from '../decorators/current-user.decorator';
import type { CurrentUser as AuthUser } from '../interfaces/current-user.interface';

@ApiTags('auth')
@ApiBearerAuth('bearer')
@Controller()
export class MeController {
  @Get('me')
  @ApiOperation({
    summary: 'Current user',
    description:
      'Mirror requireUser() / requireActionUser() with no role list — any active profile.',
  })
  me(@CurrentUser() user: AuthUser): AuthUser {
    return user;
  }

  @Get('me/admin')
  @Roles(...ADMIN)
  @ApiOperation({
    summary: 'Admin probe',
    description: 'Mirror requireActionUser(["admin"]) — 403 unless role=admin.',
  })
  admin(@CurrentUser() user: AuthUser): AuthUser {
    return user;
  }
}
