import { Module } from '@nestjs/common';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { ScheduleModule } from '@nestjs/schedule';
import { HealthController } from './health/health.controller';
import { StorageModule } from './storage/storage.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { ProfilesModule } from './profiles/profiles.module';
import { UploadsModule } from './uploads/uploads.module';
import { VerificationModule } from './verification/verification.module';
import { AdminModule } from './admin/admin.module';
import { DiscoveryModule } from './discovery/discovery.module';
import { SwipesModule } from './swipes/swipes.module';
import { MatchesModule } from './matches/matches.module';
import { ChatModule } from './chat/chat.module';
import { ReputationModule } from './reputation/reputation.module';
import { SubscriptionsModule } from './subscriptions/subscriptions.module';
import { ModerationModule } from './moderation/moderation.module';
import { ReportsModule } from './reports/reports.module';
import { PrivacyModule } from './privacy/privacy.module';

/**
 * Root module — modular monolith. Feature modules are added per sprint.
 * Sprint 1: auth (Supabase JWT + RBAC), users (/me + sync), profiles.
 * Sprint 2: uploads (R2 presign), verification (L2 selfie), admin review,
 *           discovery (L2-gated feed), swipes (mutual-match creation).
 * Sprint 3: matches (list + opener enforcement + expiry cron), chat
 *           (REST persistence + Socket.IO real-time delivery).
 * Sprint 4: reputation (interaction tiers, double-blind signals, trust-score
 *           recompute + decay, badges) feeding discovery ranking.
 * Sprint 5: subscriptions (Razorpay PREMIUM + paywall), reports + moderation
 *           (cases, ban/restrict/warn/appeal, audit), privacy (DPDP).
 */
@Module({
  imports: [
    EventEmitterModule.forRoot(),
    ScheduleModule.forRoot(),
    StorageModule,
    SubscriptionsModule,
    AuthModule,
    UsersModule,
    ProfilesModule,
    UploadsModule,
    VerificationModule,
    AdminModule,
    DiscoveryModule,
    SwipesModule,
    MatchesModule,
    ChatModule,
    ReputationModule,
    ModerationModule,
    ReportsModule,
    PrivacyModule,
  ],
  controllers: [HealthController],
  providers: [],
})
export class AppModule {}
