import { Module } from '@nestjs/common';
import { UsersModule } from '../users/users.module';
import { AuthGuard } from './auth.guard';
import { RolesGuard } from './roles.guard';
import { MinVerificationGuard } from './min-verification.guard';

/**
 * Exports guards used across feature modules. UsersModule provides the
 * user-sync service AuthGuard depends on.
 */
@Module({
  imports: [UsersModule],
  providers: [AuthGuard, RolesGuard, MinVerificationGuard],
  // Re-export UsersModule so any module importing AuthModule also gets
  // UsersService — which AuthGuard depends on when applied via @UseGuards.
  exports: [UsersModule, AuthGuard, RolesGuard, MinVerificationGuard],
})
export class AuthModule {}
