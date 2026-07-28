import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConversationParticipant } from '../../entities/conversation-participant.entity';
import { LeaveConversationCommand } from '../impl';

@CommandHandler(LeaveConversationCommand)
export class LeaveConversationHandler implements ICommandHandler<LeaveConversationCommand, void> {
  constructor(
    @InjectRepository(ConversationParticipant)
    private readonly participantRepo: Repository<ConversationParticipant>,
  ) {}

  async execute({ userId, conversationId }: LeaveConversationCommand): Promise<void> {
    const participant = await this.participantRepo.findOne({
      where: { conversationId, userId },
    });
    if (!participant) throw new NotFoundException('You are not in this conversation');
    if (participant.hasLeft) throw new ForbiddenException('You have already left this conversation');

    await this.participantRepo.update({ conversationId, userId }, { hasLeft: true });
  }
}
