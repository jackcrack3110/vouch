import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { OnEvent } from '@nestjs/event-emitter';
import type { Server, Socket } from 'socket.io';
import { verifySupabaseJwt } from '../auth/jwt.util';
import { ChatService, MESSAGE_CREATED, type MessageCreatedEvent } from './chat.service';

const room = (matchId: string) => `match:${matchId}`;

/**
 * Real-time delivery only. Persistence + opener enforcement live in
 * ChatService (REST). On a single Render instance we need no Redis adapter;
 * when we scale to multiple instances we add @socket.io/redis-adapter.
 */
@WebSocketGateway({
  cors: { origin: (process.env.CORS_ORIGIN ?? '').split(',').map((o) => o.trim()) },
})
export class ChatGateway implements OnGatewayConnection {
  @WebSocketServer() server!: Server;

  constructor(private readonly chat: ChatService) {}

  handleConnection(client: Socket) {
    const token = (client.handshake.auth?.token ?? '') as string;
    const secret = process.env.SUPABASE_JWT_SECRET;
    if (!secret) return client.disconnect(true);
    try {
      const claims = verifySupabaseJwt(token, secret);
      client.data.userId = claims.sub;
    } catch {
      client.disconnect(true);
    }
  }

  /** Join a match room after verifying the socket's user is a participant. */
  @SubscribeMessage('match:join')
  async join(@ConnectedSocket() client: Socket, @MessageBody() matchId: string) {
    const userId = client.data.userId as string | undefined;
    if (!userId || !(await this.chat.isParticipant(userId, matchId))) {
      return { ok: false };
    }
    await client.join(room(matchId));
    return { ok: true };
  }

  /** Fan out persisted messages to everyone in the match room. */
  @OnEvent(MESSAGE_CREATED)
  broadcast(event: MessageCreatedEvent) {
    this.server.to(room(event.matchId)).emit('message:new', {
      matchId: event.matchId,
      message: event.message,
    });
  }
}
