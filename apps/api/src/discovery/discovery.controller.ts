import { Controller, Get, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { MinVerification, MinVerificationGuard } from '../auth/min-verification.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import type { AuthUser } from '../auth/auth-user.type';
import { DiscoveryService } from './discovery.service';

@Controller('discover')
@UseGuards(AuthGuard, MinVerificationGuard)
@MinVerification('L2_SELFIE') // locked rule: L2 selfie required before discovery
export class DiscoveryController {
  constructor(private readonly discovery: DiscoveryService) {}

  @Get()
  feed(@CurrentUser() user: AuthUser) {
    return this.discovery.feed(user.id);
  }
}
