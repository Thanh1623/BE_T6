import {
  Controller,
  Get,
  Req,
  UnauthorizedException,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';

import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { ADMIN } from '../constants/access-matrix';
import { CurrentUser } from '../decorators/current-user.decorator';
import type { CurrentUser as AuthUser } from '../interfaces/current-user.interface';
import { AuthService } from '../services/auth.service';
import { tokenFromRequest } from '../utils/token-from-request';

@ApiTags('auth')
@ApiBearerAuth('bearer')
@Controller()
export class MeController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Get('me/gate')
  @ApiOperation({
    summary: 'Login gate',
    description:
      'Public: verify access_token and tell Next pending vs locked vs ok. Does not require is_active.',
  })
  async gate(@Req() req: Request): Promise<{ status: 'ok' | 'pending' | 'locked' }> {
    const token = tokenFromRequest(req);
    if (!token) throw new UnauthorizedException('Chưa đăng nhập');
    return this.auth.gateFromAccessToken(token);
  }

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
