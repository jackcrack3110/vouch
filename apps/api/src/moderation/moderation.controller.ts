import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { CurrentUser } from '../auth/current-user.decorator';
import type { AuthUser } from '../auth/auth-user.type';
import { ModerationService } from './moderation.service';
import { ActOnCaseDto } from './dto/act-on-case.dto';

@Controller('admin/cases')
@UseGuards(AuthGuard, RolesGuard)
@Roles('ADMIN')
export class ModerationController {
  constructor(private readonly moderation: ModerationService) {}

  @Get()
  list() {
    return this.moderation.listCases();
  }

  @Post(':id/action')
  act(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: ActOnCaseDto) {
    return this.moderation.act(user.id, id, dto);
  }
}
