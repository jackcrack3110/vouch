import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { MatchesService } from './matches.service';
import { MatchesController } from './matches.controller';

@Module({
  imports: [AuthModule],
  providers: [MatchesService],
  controllers: [MatchesController],
})
export class MatchesModule {}
