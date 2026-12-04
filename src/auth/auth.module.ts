import { Module } from '@nestjs/common';

import { AuthController } from './controllers/auth.controller';
import { MeController } from './controllers/me.controller';
import { NestAuthGuard } from './guards/nest-auth.guard';
import { RolesGuard } from './guards/roles.guard';
import { SupabaseAuthGuard } from './guards/supabase-auth.guard';
import { AuthService } from './services/auth.service';
import { TokenService } from './services/token.service';

@Module({
  controllers: [MeController, AuthController],
  providers: [
    AuthService,
    TokenService,
    SupabaseAuthGuard,
    NestAuthGuard,
    RolesGuard,
  ],
  exports: [AuthService, TokenService, SupabaseAuthGuard, NestAuthGuard],
})
export class AuthModule {}
