import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Conversation } from '../../entities/conversation.entity';
import { ConversationParticipant } from '../../entities/conversation-participant.entity';
import { Message } from '../../entities/message.entity';
import { GetMessagesHandler } from '../handlers/get-messages.handler';
import { GetMessagesQuery } from '../impl/get-messages.query';

const qb = () => ({
  where: jest.fn().mockReturnThis(),
  andWhere: jest.fn().mockReturnThis(),
  orderBy: jest.fn().mockReturnThis(),
  take: jest.fn().mockReturnThis(),
  // The handler queries ORDER BY createdAt DESC, so the mock must return
  // newest-first (as a real query would); the handler then reverses to oldest-first.
  getMany: jest.fn().mockResolvedValue([
    { id: 'm2', content: 'World', createdAt: new Date('2026-01-02') },
    { id: 'm1', content: 'Hello', createdAt: new Date('2026-01-01') },
  ]),
});

const mockConvRepo = () => ({ findOne: jest.fn() });
const mockPartRepo = () => ({ findOne: jest.fn() });
const mockMsgRepo  = () => ({ findOne: jest.fn(), createQueryBuilder: jest.fn(() => qb()) });

describe('GetMessagesHandler', () => {
  let handler: GetMessagesHandler;
  let convRepo: ReturnType<typeof mockConvRepo>;
  let partRepo: ReturnType<typeof mockPartRepo>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GetMessagesHandler,
        { provide: getRepositoryToken(Conversation),            useFactory: mockConvRepo },
        { provide: getRepositoryToken(ConversationParticipant), useFactory: mockPartRepo },
        { provide: getRepositoryToken(Message),                 useFactory: mockMsgRepo },
      ],
    }).compile();
    handler  = module.get(GetMessagesHandler);
    convRepo = module.get(getRepositoryToken(Conversation));
    partRepo = module.get(getRepositoryToken(ConversationParticipant));
  });

  afterEach(() => jest.clearAllMocks());

  it('returns messages in ascending order for a participant', async () => {
    convRepo.findOne.mockResolvedValue({ id: 'conv-1' });
    partRepo.findOne.mockResolvedValue({ conversationId: 'conv-1', userId: 'u1', hasLeft: false });

    const result = await handler.execute(new GetMessagesQuery('u1', 'conv-1', { limit: 50 }));
    expect(result).toHaveLength(2);
    expect(result[0].content).toBe('Hello'); // oldest first
  });

  it('throws NotFoundException for unknown conversation', async () => {
    convRepo.findOne.mockResolvedValue(null);
    await expect(handler.execute(new GetMessagesQuery('u1', 'conv-1', {}))).rejects.toThrow(NotFoundException);
  });

  it('throws ForbiddenException for non-participant', async () => {
    convRepo.findOne.mockResolvedValue({ id: 'conv-1' });
    partRepo.findOne.mockResolvedValue(null);
    await expect(handler.execute(new GetMessagesQuery('u1', 'conv-1', {}))).rejects.toThrow(ForbiddenException);
  });
});
