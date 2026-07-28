import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Conversation } from '../../entities/conversation.entity';
import { ConversationParticipant } from '../../entities/conversation-participant.entity';
import { GetConversationsQuery } from '../impl';

export interface ConversationSummary {
  id: string;
  title: string;
  type: string;
  lastMessageAt: Date;
  unreadCount: number;
  participantIds: string[];
}

@QueryHandler(GetConversationsQuery)
export class GetConversationsHandler implements IQueryHandler<GetConversationsQuery, ConversationSummary[]> {
  constructor(
    @InjectRepository(Conversation)
    private readonly conversationRepo: Repository<Conversation>,
    @InjectRepository(ConversationParticipant)
    private readonly participantRepo: Repository<ConversationParticipant>,
  ) {}

  async execute({ userId }: GetConversationsQuery): Promise<ConversationSummary[]> {
    // Get all conversations this user is an active participant of
    const participations = await this.participantRepo.find({
      where: { userId, hasLeft: false },
    });

    if (!participations.length) return [];

    const conversationIds = participations.map((p) => p.conversationId);

    const conversations = await this.conversationRepo
      .createQueryBuilder('c')
      .leftJoinAndSelect('c.participants', 'p')
      .leftJoinAndSelect('c.messages', 'm', 'm.deletedAt IS NULL')
      .where('c.id IN (:...ids)', { ids: conversationIds })
      .andWhere('c.deletedAt IS NULL')
      .orderBy('c.lastMessageAt', 'DESC')
      .getMany();

    return conversations.map((conv) => {
      const myParticipation = participations.find((p) => p.conversationId === conv.id);
      const lastReadAt      = myParticipation?.lastReadAt ?? new Date(0);
      const unreadCount     = conv.messages?.filter(
        (m) => m.senderId !== userId && new Date(m.createdAt) > new Date(lastReadAt)
      ).length ?? 0;

      return {
        id:            conv.id,
        title:         conv.title,
        type:          conv.type,
        contextType:   conv.contextType,
        contextId:     conv.contextId,
        lastMessageAt: conv.lastMessageAt,
        unreadCount,
        participantIds: conv.participants.map((p) => p.userId),
      };
    });
  }
}
