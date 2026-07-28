import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConversationParticipant } from '../../entities/conversation-participant.entity';
import { Message } from '../../entities/message.entity';
import { GetUnreadCountQuery } from '../impl';

@QueryHandler(GetUnreadCountQuery)
export class GetUnreadCountHandler implements IQueryHandler<GetUnreadCountQuery, { total: number }> {
  constructor(
    @InjectRepository(ConversationParticipant)
    private readonly participantRepo: Repository<ConversationParticipant>,
    @InjectRepository(Message)
    private readonly messageRepo: Repository<Message>,
  ) {}

  async execute({ userId }: GetUnreadCountQuery): Promise<{ total: number }> {
    const participations = await this.participantRepo.find({
      where: { userId, hasLeft: false },
    });

    if (!participations.length) return { total: 0 };

    let total = 0;

    for (const p of participations) {
      const lastReadAt = p.lastReadAt ?? new Date(0);
      const count = await this.messageRepo
        .createQueryBuilder('m')
        .where('m.conversationId = :cId', { cId: p.conversationId })
        .andWhere('m.senderId != :userId', { userId })
        .andWhere('m.createdAt > :lastReadAt', { lastReadAt })
        .andWhere('m.deletedAt IS NULL')
        .getCount();
      total += count;
    }

    return { total };
  }
}
