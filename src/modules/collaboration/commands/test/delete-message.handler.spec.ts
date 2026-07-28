import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Message } from '../../entities/message.entity';
import { DeleteMessageHandler } from '../handlers/delete-message.handler';
import { DeleteMessageCommand } from '../impl/delete-message.command';

const mockRepo = () => ({ findOne: jest.fn(), save: jest.fn() });

describe('DeleteMessageHandler', () => {
  let handler: DeleteMessageHandler;
  let repo: ReturnType<typeof mockRepo>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DeleteMessageHandler,
        { provide: getRepositoryToken(Message), useFactory: mockRepo },
      ],
    }).compile();
    handler = module.get(DeleteMessageHandler);
    repo    = module.get(getRepositoryToken(Message));
  });

  afterEach(() => jest.clearAllMocks());

  it('soft-deletes own message — clears content', async () => {
    const message = { id: 'msg-1', senderId: 'user-1', content: 'Hello', isDeleted: false };
    repo.findOne.mockResolvedValue(message);
    repo.save.mockImplementation(async (m) => m);

    const result = await handler.execute(new DeleteMessageCommand('user-1', 'msg-1'));
    expect(result.content).toBe('[Message deleted]');
    expect(result.isDeleted).toBe(true);
  });

  it('throws NotFoundException when message does not exist', async () => {
    repo.findOne.mockResolvedValue(null);
    await expect(handler.execute(new DeleteMessageCommand('u1', 'msg-1'))).rejects.toThrow(NotFoundException);
  });

  it('throws ForbiddenException when user is not the sender', async () => {
    repo.findOne.mockResolvedValue({ id: 'msg-1', senderId: 'other-user', content: 'Hi' });
    await expect(handler.execute(new DeleteMessageCommand('user-1', 'msg-1'))).rejects.toThrow(ForbiddenException);
  });
});
