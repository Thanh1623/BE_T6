import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { Observable } from 'rxjs';

/** Skip liveness/readiness so probes do not flood logs. */
export function isHealthPath(url: string): boolean {
  const path = url.split('?')[0] ?? url;
  return path === '/api/health' || path === '/api/health/ready';
}

@Injectable()
export class RequestLogInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const http = context.switchToHttp();
    const req = http.getRequest<Request>();
    const res = http.getResponse<Response>();
    const url = req.originalUrl || req.url || '';
    if (isHealthPath(url)) return next.handle();

    const started = Date.now();
    res.on('finish', () => {
      this.logger.log(
        `${req.method} ${url} ${res.statusCode} ${Date.now() - started}ms`,
      );
    });
    return next.handle();
  }
}
