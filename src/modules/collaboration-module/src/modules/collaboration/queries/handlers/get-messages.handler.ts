import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Conversation } from '../../entities/conversation.entity';
import { ConversationParticipant } from '../../entities/conversation-participant.entity';
import { Message } from '../../entities/message.entity';
import { GetMessagesQuery } from '../impl';

@QueryHandler(GetMessagesQuery)
export class GetMessagesHandler implements IQueryHandler<GetMessagesQuery, Message[]> {
  constructor(
    @InjectRepository(Conversation)
    private readonly conversationRepo: Repository<Conversation>,
    @InjectRepository(ConversationParticipant)
    private readonly participantRepo: Repository<ConversationParticipant>,
    @InjectRepository(Message)
    private readonly messageRepo: Repository<Message>,
  ) {}

  async execute({ userId, conversationId, dto }: GetMessagesQuery): Promise<Message[]> {
    const conversation = await this.conversationRepo.findOne({ where: { id: conversationId } });
    if (!conversation) throw new NotFoundException('Conversation not found');

    const participant = await this.participantRepo.findOne({
      where: { conversationId, userId, hasLeft: false },
    });
    if (!participant) throw new ForbiddenException('You are not a participant in this conversation');

    const qb = this.messageRepo
      .createQueryBuilder('m')
      .where('m.conversationId = :conversationId', { conversationId })
      .andWhere('m.deletedAt IS NULL')
      .orderBy('m.createdAt', 'DESC')
      .take(dto.limit ?? 50);

    // Cursor pagination — fetch messages older than the given message
    if (dto.before) {
      const cursor = await this.messageRepo.findOne({ where: { id: dto.before } });
      if (cursor) {
        qb.andWhere('m.createdAt < :cursorTime', { cursorTime: cursor.createdAt });
      }
    }

    const messages = await qb.getMany();
    return messages.reverse(); // return oldest-first for rendering
  }
}
