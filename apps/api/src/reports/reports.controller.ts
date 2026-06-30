import { Body, Controller, Delete, Param, Post, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import type { AuthUser } from '../auth/auth-user.type';
import { ReportsService } from './reports.service';
import { BlockDto, CreateReportDto } from './dto/create-report.dto';

@Controller()
@UseGuards(AuthGuard)
export class ReportsController {
  constructor(private readonly reports: ReportsService) {}

  @Post('reports')
  report(@CurrentUser() user: AuthUser, @Body() dto: CreateReportDto) {
    return this.reports.create(user.id, dto);
  }

  @Post('blocks')
  block(@CurrentUser() user: AuthUser, @Body() dto: BlockDto) {
    return this.reports.block(user.id, dto.blockedId);
  }

  @Delete('blocks/:id')
  unblock(@CurrentUser() user: AuthUser, @Param('id') blockedId: string) {
    return this.reports.unblock(user.id, blockedId);
  }
}
