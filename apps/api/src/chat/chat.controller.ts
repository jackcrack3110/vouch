import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { MinVerification, MinVerificationGuard } from '../auth/min-verification.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import type { AuthUser } from '../auth/auth-user.type';
import { ChatService } from './chat.service';
import { SendMessageDto } from './dto/send-message.dto';

@Controller('matches/:id/messages')
@UseGuards(AuthGuard, MinVerificationGuard)
@MinVerification('L2_SELFIE')
export class ChatController {
  constructor(private readonly chat: ChatService) {}

  @Get()
  history(@CurrentUser() user: AuthUser, @Param('id') matchId: string) {
    return this.chat.history(user.id, matchId);
  }

  /** REST send (also broadcast over WS to the other participant via events). */
  @Post()
  send(@CurrentUser() user: AuthUser, @Param('id') matchId: string, @Body() dto: SendMessageDto) {
    return this.chat.sendMessage(user.id, matchId, dto.body);
  }
}
