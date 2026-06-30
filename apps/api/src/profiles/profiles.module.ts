import { Module } from '@nestjs/common';
import { UsersModule } from '../users/users.module';
import { ProfilesService } from './profiles.service';
import { ProfilesController } from './profiles.controller';

// UsersModule exports AuthGuard (which @UseGuards needs here).
@Module({
  imports: [UsersModule],
  providers: [ProfilesService],
  controllers: [ProfilesController],
})
export class ProfilesModule {}
