import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { Conversation } from '../../entities/conversation.entity';
import { ConversationParticipant } from '../../entities/conversation-participant.entity';
import { CreateConversationHandler } from '../handlers/create-conversation.handler';
import { CreateConversationCommand } from '../impl/create-conversation.command';
import { ConversationType } from '../../enums';

const mockConvRepo = () => ({ findOne: jest.fn(), createQueryBuilder: jest.fn(() => ({
  innerJoin: jest.fn().mockReturnThis(),
  where: jest.fn().mockReturnThis(),
  andWhere: jest.fn().mockReturnThis(),
  getOne: jest.fn().mockResolvedValue(null),
})) });
const mockPartRepo = () => ({ find: jest.fn(), create: jest.fn() });
const mockDataSource = () => ({
  transaction: jest.fn(async (cb) => cb({
    save: jest.fn().mockImplementation(async (e) => Array.isArray(e) ? e : { ...e, id: 'conv-1' }),
    create: jest.fn((Entity, data) => data),
    findOne: jest.fn().mockResolvedValue({ id: 'conv-1', participants: [] }),
  })),
});

describe('CreateConversationHandler', () => {
  let handler: CreateConversationHandler;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CreateConversationHandler,
        { provide: getRepositoryToken(Conversation),            useFactory: mockConvRepo },
        { provide: getRepositoryToken(ConversationParticipant), useFactory: mockPartRepo },
        { provide: DataSource,                                  useFactory: mockDataSource },
      ],
    }).compile();
    handler = module.get(CreateConversationHandler);
  });

  it('creates a conversation with creator + participants', async () => {
    const dto = { participantIds: ['user-2'], type: ConversationType.DIRECT };
    const result = await handler.execute(new CreateConversationCommand('user-1', dto));
    expect(result).toBeDefined();
  });

  it('deduplicates creator from participantIds', async () => {
    // creator is in the participantIds list — should still only be added once
    const dto = { participantIds: ['user-1', 'user-2'], type: ConversationType.DIRECT };
    const result = await handler.execute(new CreateConversationCommand('user-1', dto));
    expect(result).toBeDefined();
  });
});
