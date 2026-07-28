import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConversationParticipant } from '../../entities/conversation-participant.entity';
import { Message } from '../../entities/message.entity';
import { MarkReadCommand } from '../impl';

@CommandHandler(MarkReadCommand)
export class MarkReadHandler implements ICommandHandler<MarkReadCommand, void> {
  constructor(
    @InjectRepository(ConversationParticipant)
    private readonly participantRepo: Repository<ConversationParticipant>,
    @InjectRepository(Message)
    private readonly messageRepo: Repository<Message>,
  ) {}

  async execute({ userId, conversationId, lastReadMessageId }: MarkReadCommand): Promise<void> {
    const participant = await this.participantRepo.findOne({
      where: { conversationId, userId, hasLeft: false },
    });
    if (!participant) throw new ForbiddenException('You are not a participant in this conversation');

    const message = await this.messageRepo.findOne({ where: { id: lastReadMessageId, conversationId } });
    if (!message) throw new NotFoundException('Message not found');

    await this.participantRepo.update(
      { conversationId, userId },
      { lastReadAt: message.createdAt },
    );
  }
}
