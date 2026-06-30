import { Module } from '@nestjs/common';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';
import { AuthGuard } from '../auth/auth.guard';

/**
 * UsersService is exported (AuthGuard depends on it). The controller's
 * @UseGuards(AuthGuard) needs AuthGuard available in this module's context,
 * so it is provided here too.
 */
@Module({
  providers: [UsersService, AuthGuard],
  controllers: [UsersController],
  exports: [UsersService, AuthGuard],
})
export class UsersModule {}
