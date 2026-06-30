import { Controller, Get, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { MinVerification, MinVerificationGuard } from '../auth/min-verification.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import type { AuthUser } from '../auth/auth-user.type';
import { SwipesService } from './swipes.service';

@Controller('likes')
@UseGuards(AuthGuard, MinVerificationGuard)
@MinVerification('L2_SELFIE')
export class LikesController {
  constructor(private readonly swipes: SwipesService) {}

  /** Who liked you. Profiles revealed only for PREMIUM; free users see a count. */
  @Get('received')
  received(@CurrentUser() user: AuthUser) {
    return this.swipes.whoLikedMe(user.id);
  }
}
