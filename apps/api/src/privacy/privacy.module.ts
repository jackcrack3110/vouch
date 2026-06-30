import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { PrivacyService } from './privacy.service';
import { PrivacyController } from './privacy.controller';

@Module({
  imports: [AuthModule],
  providers: [PrivacyService],
  controllers: [PrivacyController],
})
export class PrivacyModule {}
