import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { ForbiddenException, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Conversation } from '../../entities/conversation.entity';
import { ConversationParticipant } from '../../entities/conversation-participant.entity';
import { Message } from '../../entities/message.entity';
import { SendMessageCommand } from '../impl';

@CommandHandler(SendMessageCommand)
export class SendMessageHandler implements ICommandHandler<SendMessageCommand, Message> {
  private readonly logger = new Logger(SendMessageHandler.name);

  constructor(
    @InjectRepository(Conversation)
    private readonly conversationRepo: Repository<Conversation>,
    @InjectRepository(ConversationParticipant)
    private readonly participantRepo: Repository<ConversationParticipant>,
    @InjectRepository(Message)
    private readonly messageRepo: Repository<Message>,
  ) {}

  async execute({ senderId, conversationId, dto }: SendMessageCommand): Promise<Message> {
    const conversation = await this.conversationRepo.findOne({ where: { id: conversationId } });
    if (!conversation) throw new NotFoundException('Conversation not found');

    // Ensure sender is an active participant
    const participant = await this.participantRepo.findOne({
      where: { conversationId, userId: senderId, hasLeft: false },
    });
    if (!participant) throw new ForbiddenException('You are not a participant in this conversation');

    const message = await this.messageRepo.save(
      this.messageRepo.create({
        conversationId,
        senderId,
        content:       dto.content,
        attachmentUrl: dto.attachmentUrl ?? null,
      }),
    );

    // Update lastMessageAt for inbox sorting
    await this.conversationRepo.update(conversationId, { lastMessageAt: message.createdAt });

    this.logger.log(`Message ${message.id} sent in conversation ${conversationId}`);
    return message;
  }
}
