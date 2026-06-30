import { Controller, Get, Post, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import type { AuthUser } from '../auth/auth-user.type';
import { SubscriptionsService } from './subscriptions.service';

@Controller('subscriptions')
@UseGuards(AuthGuard)
export class SubscriptionsController {
  constructor(private readonly subs: SubscriptionsService) {}

  @Get()
  status(@CurrentUser() user: AuthUser) {
    return this.subs.status(user.id);
  }

  @Post('checkout')
  checkout(@CurrentUser() user: AuthUser) {
    return this.subs.createCheckout(user.id);
  }
}
