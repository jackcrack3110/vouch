import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { prisma } from '@vouch/database';
import { canUserOpen } from '../matches/matches.service';

export interface ChatMessage {
  id: string;
  senderId: string;
  body: string;
  createdAt: Date;
}

export const MESSAGE_CREATED = 'message.created';
export interface MessageCreatedEvent {
  matchId: string;
  recipientId: string;
  message: ChatMessage;
}

@Injectable()
export class ChatService {
  constructor(private readonly events: EventEmitter2) {}

  async isParticipant(userId: string, matchId: string): Promise<boolean> {
    const m = await prisma.match.findUnique({
      where: { id: matchId },
      select: { userAId: true, userBId: true },
    });
    return !!m && (m.userAId === userId || m.userBId === userId);
  }

  /**
   * Send a message. Enforces the mode-aware opener rule on the FIRST message:
   * WOMEN_FIRST => only the female participant may open; EITHER_PARTY => anyone.
   * Opening a PENDING_OPEN match creates the conversation and flips it ACTIVE.
   */
  async sendMessage(userId: string, matchId: string, body: string): Promise<ChatMessage> {
    const match = await prisma.match.findUnique({
      where: { id: matchId },
      include: { conversation: true },
    });
    if (!match) throw new NotFoundException('Match not found');
    if (match.userAId !== userId && match.userBId !== userId) {
      throw new ForbiddenException('Not your match');
    }
    const otherId = match.userAId === userId ? match.userBId : match.userAId;

    const blocked = await prisma.block.findFirst({
      where: {
        OR: [
          { blockerId: userId, blockedId: otherId },
          { blockerId: otherId, blockedId: userId },
        ],
      },
      select: { blockerId: true },
    });
    if (blocked) throw new ForbiddenException('Conversation unavailable');

    if (match.status === 'EXPIRED' || match.status === 'CLOSED') {
      throw new BadRequestException('This match is no longer active');
    }

    let conversationId = match.conversation?.id;

    if (match.status === 'PENDING_OPEN') {
      if (match.expiresAt < new Date()) {
        await prisma.match.update({ where: { id: matchId }, data: { status: 'EXPIRED' } });
        throw new BadRequestException('This match has expired');
      }
      if (match.openerRule === 'WOMEN_FIRST') {
        const me = await prisma.profile.findUnique({
          where: { userId },
          select: { gender: true },
        });
        if (!canUserOpen('WOMEN_FIRST', me?.gender)) {
          throw new ForbiddenException('She sends the first message in this match');
        }
      }
      const convo = await prisma.conversation.upsert({
        where: { matchId },
        create: { matchId },
        update: {},
      });
      conversationId = convo.id;
      await prisma.match.update({
        where: { id: matchId },
        data: { status: 'ACTIVE', openedAt: new Date() },
      });
    }

    if (!conversationId) {
      const convo = await prisma.conversation.upsert({
        where: { matchId },
        create: { matchId },
        update: {},
      });
      conversationId = convo.id;
    }

    const message = await prisma.message.create({
      data: { conversationId, senderId: userId, body },
      select: { id: true, senderId: true, body: true, createdAt: true },
    });
    await prisma.conversation.update({
      where: { id: conversationId },
      data: { lastMsgAt: message.createdAt },
    });

    const event: MessageCreatedEvent = { matchId, recipientId: otherId, message };
    this.events.emit(MESSAGE_CREATED, event);
    return message;
  }

  /** Conversation history + the metadata the client needs to render the composer. */
  async history(userId: string, matchId: string) {
    const match = await prisma.match.findUnique({
      where: { id: matchId },
      include: { conversation: true },
    });
    if (!match) throw new NotFoundException('Match not found');
    if (match.userAId !== userId && match.userBId !== userId) {
      throw new ForbiddenException('Not your match');
    }

    const otherId = match.userAId === userId ? match.userBId : match.userAId;
    const [counterpart, me] = await Promise.all([
      prisma.profile.findUnique({ where: { userId: otherId }, select: { displayName: true } }),
      prisma.profile.findUnique({ where: { userId }, select: { gender: true } }),
    ]);

    const expired = match.status === 'PENDING_OPEN' && match.expiresAt < new Date();
    const status = expired ? 'EXPIRED' : match.status;

    const canOpen = status === 'PENDING_OPEN' ? canUserOpen(match.openerRule, me?.gender) : false;
    const canSend = status === 'ACTIVE' || canOpen;

    let hint: string | null = null;
    if (status === 'PENDING_OPEN' && !canOpen) {
      hint = 'Waiting for her to send the first message.';
    } else if (status === 'PENDING_OPEN' && canOpen) {
      hint = 'Say hi to start the conversation.';
    } else if (status === 'EXPIRED') {
      hint = 'This match expired before anyone said hi.';
    }

    const messages: ChatMessage[] = match.conversation
      ? await prisma.message.findMany({
          where: { conversationId: match.conversation.id, deletedAt: null },
          orderBy: { createdAt: 'asc' },
          take: 200,
          select: { id: true, senderId: true, body: true, createdAt: true },
        })
      : [];

    return {
      matchId,
      meId: userId,
      counterpartName: counterpart?.displayName ?? '',
      status,
      openerRule: match.openerRule,
      canSend,
      hint,
      messages,
    };
  }
}
