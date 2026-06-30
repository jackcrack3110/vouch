import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import type { AuthUser } from '../auth/auth-user.type';
import { PrivacyService } from './privacy.service';
import { ConsentDto } from './dto/consent.dto';

@Controller('privacy')
@UseGuards(AuthGuard)
export class PrivacyController {
  constructor(private readonly privacy: PrivacyService) {}

  @Post('consent')
  consent(@CurrentUser() user: AuthUser, @Body() dto: ConsentDto) {
    return this.privacy.recordConsent(user.id, dto);
  }

  @Get('consents')
  consents(@CurrentUser() user: AuthUser) {
    return this.privacy.listConsents(user.id);
  }

  @Get('export')
  export(@CurrentUser() user: AuthUser) {
    return this.privacy.exportData(user.id);
  }

  @Post('delete')
  remove(@CurrentUser() user: AuthUser) {
    return this.privacy.deleteAccount(user.id);
  }
}
