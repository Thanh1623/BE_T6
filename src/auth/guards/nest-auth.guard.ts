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

const LOGIN_REQUIRED = 'Chưa đăng nhập';
const BEARER = /^Bearer\s+(\S+)/i;

/**
 * Thay SupabaseAuthGuard khi AUTH_NATIVE=1 (xem app.module.ts). Verify JWT Nest tự ký — không gọi Supabase.
 * Cookie `nt_at` là chuỗi JWT thẳng (không như cookie nhiều-mảnh của Supabase SSR) nên không cần ráp lại.
 */
@Injectable()
export class NestAuthGuard implements CanActivate {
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

    const user = await this.auth.userFromNativeAccessToken(token);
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

function tokenFromRequest(req: Request): string | null {
  const header = req.headers.authorization;
  if (header) {
    const match = BEARER.exec(header);
    if (match?.[1]) return match[1];
  }
  const cookies = req.cookies as Record<string, string | undefined> | undefined;
  return cookies?.nt_at ?? null;
}

function isSwaggerPath(path: string): boolean {
  return (
    path === '/api/docs' ||
    path.startsWith('/api/docs/') ||
    path === '/api/docs-json'
  );
}
