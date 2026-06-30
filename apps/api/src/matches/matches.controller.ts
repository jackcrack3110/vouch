import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { MinVerification, MinVerificationGuard } from '../auth/min-verification.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import type { AuthUser } from '../auth/auth-user.type';
import { MatchesService } from './matches.service';

@Controller('matches')
@UseGuards(AuthGuard, MinVerificationGuard)
@MinVerification('L2_SELFIE')
export class MatchesController {
  constructor(private readonly matches: MatchesService) {}

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.matches.list(user.id);
  }

  @Get(':id')
  detail(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.matches.detail(user.id, id);
  }
}
