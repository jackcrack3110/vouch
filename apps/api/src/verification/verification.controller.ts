import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import type { AuthUser } from '../auth/auth-user.type';
import { VerificationService } from './verification.service';
import { SubmitSelfieDto } from './dto/submit-selfie.dto';

@Controller('verify')
@UseGuards(AuthGuard)
export class VerificationController {
  constructor(private readonly verification: VerificationService) {}

  @Post('selfie')
  submitSelfie(@CurrentUser() user: AuthUser, @Body() dto: SubmitSelfieDto) {
    return this.verification.submitSelfie(user.id, dto.key);
  }

  @Get('status')
  status(@CurrentUser() user: AuthUser) {
    return this.verification.status(user.id);
  }
}
