import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { MinVerification, MinVerificationGuard } from '../auth/min-verification.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import type { AuthUser } from '../auth/auth-user.type';
import { SwipesService } from './swipes.service';
import { CreateSwipeDto } from './dto/create-swipe.dto';

@Controller('swipes')
@UseGuards(AuthGuard, MinVerificationGuard)
@MinVerification('L2_SELFIE')
export class SwipesController {
  constructor(private readonly swipes: SwipesService) {}

  @Post()
  swipe(@CurrentUser() user: AuthUser, @Body() dto: CreateSwipeDto) {
    return this.swipes.swipe(user.id, dto);
  }
}
