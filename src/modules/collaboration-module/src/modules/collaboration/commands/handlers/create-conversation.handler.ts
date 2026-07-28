import { CommandHandler, EventBus, ICommandHandler } from '@nestjs/cqrs';
import { ConflictException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Conversation } from '../../entities/conversation.entity';
import { ConversationParticipant } from '../../entities/conversation-participant.entity';
import { CreateConversationCommand } from '../impl';
import { ConversationType } from '../../enums';

@CommandHandler(CreateConversationCommand)
export class CreateConversationHandler implements ICommandHandler<CreateConversationCommand, Conversation> {
  private readonly logger = new Logger(CreateConversationHandler.name);

  constructor(
    @InjectRepository(Conversation)
    private readonly conversationRepo: Repository<Conversation>,
    @InjectRepository(ConversationParticipant)
    private readonly participantRepo: Repository<ConversationParticipant>,
    private readonly dataSource: DataSource,
  ) {}

  async execute({ creatorId, dto }: CreateConversationCommand): Promise<Conversation> {
    const allParticipantIds = [...new Set([creatorId, ...dto.participantIds])];

    // For direct messages, prevent duplicate conversations between the same two users
    if (dto.type === ConversationType.DIRECT && allParticipantIds.length === 2) {
      const existing = await this.findExistingDirect(allParticipantIds[0], allParticipantIds[1]);
      if (existing) return existing;
    }

    return this.dataSource.transaction(async (manager) => {
      const conversation = await manager.save(
        manager.create(Conversation, {
          title:       dto.title,
          type:        dto.type ?? ConversationType.DIRECT,
          contextType: dto.contextType ?? null,
          contextId:   dto.contextId   ?? null,
          lastMessageAt: new Date(),
        }),
      );

      const participants = allParticipantIds.map((userId) =>
        manager.create(ConversationParticipant, { conversationId: conversation.id, userId }),
      );
      await manager.save(participants);

      this.logger.log(`Created conversation ${conversation.id} with ${participants.length} participants`);
      return manager.findOne(Conversation, {
        where: { id: conversation.id },
        relations: ['participants'],
      });
    });
  }

  private async findExistingDirect(userA: string, userB: string): Promise<Conversation | null> {
    // Find conversations where both users are participants and type is DIRECT
    return this.conversationRepo
      .createQueryBuilder('c')
      .innerJoin('c.participants', 'pA', 'pA.userId = :userA', { userA })
      .innerJoin('c.participants', 'pB', 'pB.userId = :userB', { userB })
      .where('c.type = :type', { type: ConversationType.DIRECT })
      .andWhere('c.deletedAt IS NULL')
      .getOne();
  }
}
