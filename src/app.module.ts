import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';

import { AuthModule } from './auth/auth.module';
import { NestAuthGuard } from './auth/guards/nest-auth.guard';
import { RolesGuard } from './auth/guards/roles.guard';
import { SupabaseAuthGuard } from './auth/guards/supabase-auth.guard';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { RequestLogInterceptor } from './common/interceptors/request-log.interceptor';
import { AppConfigModule } from './config/config.module';
import { HealthModule } from './health/health.module';
import { NcptspModule } from './ncptsp/ncptsp.module';

@Module({
  imports: [AppConfigModule, AuthModule, HealthModule, NcptspModule],
  providers: [
    {
      provide: APP_FILTER,
      useClass: AllExceptionsFilter,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: RequestLogInterceptor,
    },
    {
      // Rollout (xem docs/CUTOVER.md khi viết): AUTH_NATIVE=1 → Nest tự cấp JWT (NestAuthGuard).
      // Mặc định vẫn SupabaseAuthGuard cho tới khi FE chuyển cookie xong (cutover 1 lượt, xem plan).
      provide: APP_GUARD,
      useFactory: (
        config: ConfigService,
        nestGuard: NestAuthGuard,
        supaGuard: SupabaseAuthGuard,
      ) => (config.get<string>('AUTH_NATIVE') === '1' ? nestGuard : supaGuard),
      inject: [ConfigService, NestAuthGuard, SupabaseAuthGuard],
    },
    {
      provide: APP_GUARD,
      useClass: RolesGuard,
    },
  ],
})
export class AppModule {}
