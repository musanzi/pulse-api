import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CollaborationController } from './controllers/collaboration.controller';
import { CollaborationGateway } from './gateways/collaboration.gateway';
import { Conversation } from './entities/conversation.entity';
import { ConversationParticipant } from './entities/conversation-participant.entity';
import { Message } from './entities/message.entity';

// Command handlers
import {
  CreateConversationHandler,
  SendMessageHandler,
  MarkReadHandler,
  DeleteMessageHandler,
  LeaveConversationHandler,
} from './commands/handlers';

// Query handlers
import {
  GetConversationsHandler,
  GetMessagesHandler,
  GetUnreadCountHandler,
} from './queries/handlers';

const CommandHandlers = [
  CreateConversationHandler,
  SendMessageHandler,
  MarkReadHandler,
  DeleteMessageHandler,
  LeaveConversationHandler,
];

const QueryHandlers = [
  GetConversationsHandler,
  GetMessagesHandler,
  GetUnreadCountHandler,
];

@Module({
  imports: [
    CqrsModule,
    TypeOrmModule.forFeature([Conversation, ConversationParticipant, Message]),
  ],
  controllers: [CollaborationController],
  providers: [...CommandHandlers, ...QueryHandlers, CollaborationGateway],
  exports: [CollaborationGateway],
})
export class CollaborationModule {}
