import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { InteractionService } from './interaction.service';
import { ReputationService } from './reputation.service';
import { ReputationController } from './reputation.controller';

/**
 * InteractionService listens to MESSAGE_CREATED (global event emitter) to
 * qualify Tier 1 — no direct dependency on ChatModule.
 */
@Module({
  imports: [AuthModule],
  providers: [InteractionService, ReputationService],
  controllers: [ReputationController],
  exports: [ReputationService],
})
export class ReputationModule {}
