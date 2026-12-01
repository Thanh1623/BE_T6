import { Module } from '@nestjs/common';

import { MeController } from './controllers/me.controller';
import { RolesGuard } from './guards/roles.guard';
import { SupabaseAuthGuard } from './guards/supabase-auth.guard';
import { AuthService } from './services/auth.service';

@Module({
  controllers: [MeController],
  providers: [AuthService, SupabaseAuthGuard, RolesGuard],
  exports: [AuthService],
})
export class AuthModule {}
