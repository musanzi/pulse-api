import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Conversation } from '../../entities/conversation.entity';
import { ConversationParticipant } from '../../entities/conversation-participant.entity';
import { Message } from '../../entities/message.entity';
import { SendMessageHandler } from '../handlers/send-message.handler';
import { SendMessageCommand } from '../impl/send-message.command';

const mockConvRepo = () => ({ findOne: jest.fn(), update: jest.fn() });
const mockPartRepo = () => ({ findOne: jest.fn() });
const mockMsgRepo  = () => ({ findOne: jest.fn(), create: jest.fn(), save: jest.fn() });

describe('SendMessageHandler', () => {
  let handler: SendMessageHandler;
  let convRepo: ReturnType<typeof mockConvRepo>;
  let partRepo: ReturnType<typeof mockPartRepo>;
  let msgRepo:  ReturnType<typeof mockMsgRepo>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SendMessageHandler,
        { provide: getRepositoryToken(Conversation),            useFactory: mockConvRepo },
        { provide: getRepositoryToken(ConversationParticipant), useFactory: mockPartRepo },
        { provide: getRepositoryToken(Message),                 useFactory: mockMsgRepo },
      ],
    }).compile();
    handler  = module.get(SendMessageHandler);
    convRepo = module.get(getRepositoryToken(Conversation));
    partRepo = module.get(getRepositoryToken(ConversationParticipant));
    msgRepo  = module.get(getRepositoryToken(Message));
  });

  afterEach(() => jest.clearAllMocks());

  it('sends a message when user is a participant', async () => {
    const conv    = { id: 'conv-1' };
    const part    = { conversationId: 'conv-1', userId: 'user-1', hasLeft: false };
    const message = { id: 'msg-1', conversationId: 'conv-1', senderId: 'user-1', content: 'Hello', createdAt: new Date() };
    convRepo.findOne.mockResolvedValue(conv);
    partRepo.findOne.mockResolvedValue(part);
    msgRepo.create.mockReturnValue(message);
    msgRepo.save.mockResolvedValue(message);
    convRepo.update.mockResolvedValue({});

    const result = await handler.execute(new SendMessageCommand('user-1', 'conv-1', { content: 'Hello' }));
    expect(result.content).toBe('Hello');
    expect(convRepo.update).toHaveBeenCalled();
  });

  it('throws NotFoundException when conversation does not exist', async () => {
    convRepo.findOne.mockResolvedValue(null);
    await expect(handler.execute(new SendMessageCommand('u1', 'conv-1', { content: 'Hi' }))).rejects.toThrow(NotFoundException);
  });

  it('throws ForbiddenException when user is not a participant', async () => {
    convRepo.findOne.mockResolvedValue({ id: 'conv-1' });
    partRepo.findOne.mockResolvedValue(null);
    await expect(handler.execute(new SendMessageCommand('u1', 'conv-1', { content: 'Hi' }))).rejects.toThrow(ForbiddenException);
  });
});
