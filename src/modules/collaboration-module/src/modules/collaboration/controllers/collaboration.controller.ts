import {
  Body, Controller, Delete, Get, HttpCode, HttpStatus,
  Param, ParseUUIDPipe, Post, Query,
} from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { CurrentUser } from '@/modules/auth/decorators';
import { CreateConversationDto } from '../dto/create-conversation.dto';
import { SendMessageDto } from '../dto/send-message.dto';
import { GetMessagesDto } from '../dto/get-messages.dto';
import { MarkReadDto } from '../dto/mark-read.dto';
import {
  CreateConversationCommand,
  SendMessageCommand,
  MarkReadCommand,
  DeleteMessageCommand,
  LeaveConversationCommand,
} from '../commands/impl';
import {
  GetConversationsQuery,
  GetMessagesQuery,
  GetUnreadCountQuery,
} from '../queries/impl';
import { CollaborationGateway } from '../gateways/collaboration.gateway';

/**
 * No @UseGuards needed — AuthGuard is APP_GUARD in AppModule.
 * All routes require authentication by default.
 */
@Controller('collaboration')
export class CollaborationController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
    private readonly gateway: CollaborationGateway,
  ) {}

  // ── Conversations ──────────────────────────────────────────────────────────

  /** GET /collaboration/conversations — inbox: all conversations for current user */
  @Get('conversations')
  getConversations(@CurrentUser('id') userId: string) {
    return this.queryBus.execute(new GetConversationsQuery(userId));
  }

  /** POST /collaboration/conversations — start a new conversation or DM */
  @Post('conversations')
  createConversation(
    @CurrentUser('id') userId: string,
    @Body() dto: CreateConversationDto,
  ) {
    return this.commandBus.execute(new CreateConversationCommand(userId, dto));
  }

  /** DELETE /collaboration/conversations/:id/leave — leave a conversation */
  @Delete('conversations/:id/leave')
  @HttpCode(HttpStatus.NO_CONTENT)
  async leaveConversation(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) conversationId: string,
  ) {
    await this.commandBus.execute(new LeaveConversationCommand(userId, conversationId));
  }

  // ── Messages ───────────────────────────────────────────────────────────────

  /** GET /collaboration/conversations/:id/messages — paginated message history */
  @Get('conversations/:id/messages')
  getMessages(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) conversationId: string,
    @Query() dto: GetMessagesDto,
  ) {
    return this.queryBus.execute(new GetMessagesQuery(userId, conversationId, dto));
  }

  /** POST /collaboration/conversations/:id/messages — send a message */
  @Post('conversations/:id/messages')
  async sendMessage(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) conversationId: string,
    @Body() dto: SendMessageDto,
  ) {
    const message = await this.commandBus.execute(
      new SendMessageCommand(userId, conversationId, dto),
    );

    // Push real-time notification to all participants in the room
    this.gateway.broadcastMessage(conversationId, message);

    return message;
  }

  /** PATCH /collaboration/conversations/:id/read — mark messages as read */
  @Post('conversations/:id/read')
  @HttpCode(HttpStatus.NO_CONTENT)
  async markRead(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) conversationId: string,
    @Body() dto: MarkReadDto,
  ) {
    await this.commandBus.execute(
      new MarkReadCommand(userId, conversationId, dto.lastReadMessageId),
    );

    // Update unread badge count in real-time
    const { total } = await this.queryBus.execute(new GetUnreadCountQuery(userId));
    this.gateway.notifyUnreadUpdate(userId, total);
  }

  /** DELETE /collaboration/messages/:messageId — soft-delete own message */
  @Delete('messages/:messageId')
  async deleteMessage(
    @CurrentUser('id') userId: string,
    @Param('messageId', ParseUUIDPipe) messageId: string,
  ) {
    const message = await this.commandBus.execute(new DeleteMessageCommand(userId, messageId));
    this.gateway.broadcastDeletion(message.conversationId, messageId);
    return message;
  }

  // ── Unread count ───────────────────────────────────────────────────────────

  /** GET /collaboration/unread — total unread messages across all conversations */
  @Get('unread')
  getUnreadCount(@CurrentUser('id') userId: string) {
    return this.queryBus.execute(new GetUnreadCountQuery(userId));
  }
}
