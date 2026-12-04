import {
  Body,
  Controller,
  HttpCode,
  Post,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import { Public } from '../../common/decorators/public.decorator';
import { CurrentUser } from '../decorators/current-user.decorator';
import { LoginDto } from '../dto/login.dto';
import { RefreshDto } from '../dto/refresh.dto';
import type { CurrentUser as AuthUser } from '../interfaces/current-user.interface';
import { AuthService } from '../services/auth.service';
import { verifyTurnstile } from '../utils/captcha';

type LoginResponseStatus = 'ok' | 'pending' | 'locked' | 'invalid' | 'captcha';

interface LoginResponse {
  status: LoginResponseStatus;
  access_token?: string;
  refresh_token?: string;
}

/**
 * Nest tự cấp JWT (AUTH_NATIVE=1) — thay Supabase Auth. FE (Vercel) và Nest (Railway) khác domain nên
 * KHÔNG set cookie ở đây: trả token qua JSON, Next tự set cookie `nt_at`/`nt_rt` trên response của nó.
 */
@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly config: ConfigService,
  ) {}

  @Public()
  @Post('login')
  @HttpCode(200)
  @ApiOperation({
    summary: 'Đăng nhập',
    description:
      'Thay signInWithPassword + /me/gate — một lượt gọi. status: ok | pending | locked | invalid | captcha.',
  })
  async login(@Body() body: LoginDto): Promise<LoginResponse> {
    const captchaOk = await verifyTurnstile(
      this.config.get<string>('TURNSTILE_SECRET_KEY'),
      body.captchaToken,
    );
    if (!captchaOk) return { status: 'captcha' };
    const result = await this.auth.login(body.email, body.password);
    return {
      status: result.status,
      access_token: result.accessToken,
      refresh_token: result.refreshToken,
    };
  }

  @Public()
  @Post('refresh')
  @HttpCode(200)
  @ApiOperation({
    summary: 'Xoay refresh token',
    description:
      'Thay làm mới phiên tự động của @supabase/ssr trong src/proxy.ts.',
  })
  async refresh(@Body() body: RefreshDto): Promise<LoginResponse> {
    const result = await this.auth.rotateRefreshToken(body.refresh_token);
    if (!result)
      throw new UnauthorizedException('Phiên đã hết hạn — đăng nhập lại');
    return {
      status: 'ok',
      access_token: result.accessToken,
      refresh_token: result.refreshToken,
    };
  }

  @Post('logout')
  @HttpCode(204)
  @ApiOperation({
    summary:
      'Đăng xuất phiên hiện tại (khoá đúng family của refresh token gửi lên)',
  })
  async logout(@Body() body: RefreshDto): Promise<void> {
    await this.auth.logout(body.refresh_token);
  }

  @Post('logout-all')
  @HttpCode(204)
  @ApiOperation({
    summary: 'Đăng xuất mọi thiết bị',
    description: 'Thay auth.signOut({scope:"global"}) — signOutEverywhere.',
  })
  async logoutAll(@CurrentUser() user: AuthUser): Promise<void> {
    await this.auth.revokeAllForUser(user.id);
  }
}
