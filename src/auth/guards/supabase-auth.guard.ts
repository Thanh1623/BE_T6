import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';

import { IS_PUBLIC_KEY } from '../../common/decorators/public.decorator';
import type { AuthenticatedRequest } from '../interfaces/authenticated-request.interface';
import { AuthService } from '../services/auth.service';
import { tokenFromRequest } from '../utils/token-from-request';

const LOGIN_REQUIRED = 'Chưa đăng nhập';

@Injectable()
export class SupabaseAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly auth: AuthService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (this.isPublic(context)) return true;

    const req = context.switchToHttp().getRequest<Request>();
    if (isSwaggerPath(req.path)) return true;

    const token = tokenFromRequest(req);
    if (!token) throw new UnauthorizedException(LOGIN_REQUIRED);

    const user = await this.auth.userFromAccessToken(token);
    if (!user) throw new UnauthorizedException(LOGIN_REQUIRED);

    (req as AuthenticatedRequest).user = user;
    return true;
  }

  private isPublic(context: ExecutionContext): boolean {
    return (
      this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
        context.getHandler(),
        context.getClass(),
      ]) === true
    );
  }
}

function isSwaggerPath(path: string): boolean {
  return (
    path === '/api/docs' ||
    path.startsWith('/api/docs/') ||
    path === '/api/docs-json'
  );
}
