import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { Logger, UseGuards } from '@nestjs/common';
import { SendMessageCommand } from '../commands/impl';
import { MarkReadCommand } from '../commands/impl';
import { SendMessageDto } from '../dto/send-message.dto';
import { MarkReadDto } from '../dto/mark-read.dto';

/**
 * CollaborationGateway — real-time WebSocket layer for messaging.
 *
 * Connection flow:
 *   1. Client connects with a valid JWT in the handshake auth header.
 *   2. On connection, client emits `join-conversation` for each active thread.
 *   3. When a message is sent via REST, the handler calls broadcastMessage()
 *      which emits `new-message` to all sockets in that conversation room.
 *
 * REST vs WebSocket:
 *   - REST handles persistence (send, delete, mark-read).
 *   - WebSocket handles delivery notification only.
 *   - This keeps the gateway stateless and easy to test.
 */
@WebSocketGateway({
  namespace: 'collaboration',
  cors: { origin: '*' }, // tighten in production
})
export class CollaborationGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  private readonly server: Server;

  private readonly logger = new Logger(CollaborationGateway.name);

  // userId → Set of socket IDs (one user can have multiple tabs/devices)
  private readonly userSockets = new Map<string, Set<string>>();

  handleConnection(client: Socket) {
    // userId is attached by the WsJwtGuard (from AuthModule)
    const userId = client.data?.userId as string;
    if (!userId) {
      client.disconnect();
      return;
    }

    if (!this.userSockets.has(userId)) this.userSockets.set(userId, new Set());
    this.userSockets.get(userId).add(client.id);
    this.logger.log(`User ${userId} connected (socket ${client.id})`);
  }

  handleDisconnect(client: Socket) {
    const userId = client.data?.userId as string;
    if (userId && this.userSockets.has(userId)) {
      this.userSockets.get(userId).delete(client.id);
      if (this.userSockets.get(userId).size === 0) this.userSockets.delete(userId);
    }
    this.logger.log(`Socket ${client.id} disconnected`);
  }

  /** Client joins a room for a specific conversation */
  @SubscribeMessage('join-conversation')
  handleJoin(@MessageBody() conversationId: string, @ConnectedSocket() client: Socket) {
    client.join(`conversation:${conversationId}`);
    return { event: 'joined', data: conversationId };
  }

  /** Client leaves a conversation room */
  @SubscribeMessage('leave-conversation')
  handleLeave(@MessageBody() conversationId: string, @ConnectedSocket() client: Socket) {
    client.leave(`conversation:${conversationId}`);
    return { event: 'left', data: conversationId };
  }

  // ── Outbound broadcasts (called from command handlers via gateway) ────────

  /** Broadcast a new message to everyone in the conversation room */
  broadcastMessage(conversationId: string, message: unknown) {
    this.server.to(`conversation:${conversationId}`).emit('new-message', message);
  }

  /** Notify a specific user that their unread count changed */
  notifyUnreadUpdate(userId: string, unreadCount: number) {
    const sockets = this.userSockets.get(userId);
    if (!sockets) return;
    for (const socketId of sockets) {
      this.server.to(socketId).emit('unread-update', { unreadCount });
    }
  }

  /** Broadcast a message deletion to the conversation room */
  broadcastDeletion(conversationId: string, messageId: string) {
    this.server.to(`conversation:${conversationId}`).emit('message-deleted', { messageId });
  }
}
