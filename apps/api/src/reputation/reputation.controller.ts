import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { MinVerification, MinVerificationGuard } from '../auth/min-verification.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import type { AuthUser } from '../auth/auth-user.type';
import { InteractionService } from './interaction.service';
import { ReputationService } from './reputation.service';
import { SubmitReputationDto } from './dto/submit-reputation.dto';

@Controller()
@UseGuards(AuthGuard, MinVerificationGuard)
@MinVerification('L2_SELFIE')
export class ReputationController {
  constructor(
    private readonly reputation: ReputationService,
    private readonly interactions: InteractionService,
  ) {}

  @Get('reputation/me')
  myTrust(@CurrentUser() user: AuthUser) {
    return this.reputation.myTrust(user.id);
  }

  @Get('matches/:id/reputation')
  eligible(@CurrentUser() user: AuthUser, @Param('id') matchId: string) {
    return this.reputation.eligible(user.id, matchId);
  }

  @Post('matches/:id/reputation')
  submit(
    @CurrentUser() user: AuthUser,
    @Param('id') matchId: string,
    @Body() dto: SubmitReputationDto,
  ) {
    return this.reputation.submit(user.id, matchId, dto.signals);
  }

  @Post('matches/:id/met')
  declareMet(@CurrentUser() user: AuthUser, @Param('id') matchId: string) {
    return this.interactions.declareMet(user.id, matchId);
  }

  @Post('matches/:id/met/object')
  objectMet(@CurrentUser() user: AuthUser, @Param('id') matchId: string) {
    return this.interactions.objectMet(user.id, matchId);
  }
}
