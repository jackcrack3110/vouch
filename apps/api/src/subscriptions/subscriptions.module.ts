import { Global, Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { SubscriptionsService } from './subscriptions.service';
import { SubscriptionsController } from './subscriptions.controller';
import { WebhooksController } from './webhooks.controller';

/** Global so swipes/discovery/likes can check premium without re-importing. */
@Global()
@Module({
  imports: [AuthModule],
  providers: [SubscriptionsService],
  controllers: [SubscriptionsController, WebhooksController],
  exports: [SubscriptionsService],
})
export class SubscriptionsModule {}
