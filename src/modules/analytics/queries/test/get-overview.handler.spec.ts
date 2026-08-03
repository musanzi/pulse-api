import { BadRequestException, Logger } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { mockDependency } from '@/shared/helpers';
import { GetOverviewQuery } from '../impl';
import { GetOverviewHandler } from '../handlers/get-overview.handler';

describe('GetOverviewHandler', () => {
  let repository: { count: jest.Mock };
  let dataSource: jest.Mocked<Pick<DataSource, 'getRepository'>>;
  let handler: GetOverviewHandler;
  let loggerErrorSpy: jest.SpyInstance;

  beforeEach(() => {
    repository = { count: jest.fn() };
    dataSource = { getRepository: jest.fn().mockReturnValue(repository) };
    handler = new GetOverviewHandler(mockDependency<DataSource>(dataSource));
    loggerErrorSpy = jest.spyOn(Logger.prototype, 'error').mockImplementation();
  });

  afterEach(() => {
    loggerErrorSpy.mockRestore();
  });

  it('returns headline counts across every module', async () => {
    // Call order: users, talents, quests, openQuests, applications, organisations, recommendations, matches
    repository.count
      .mockResolvedValueOnce(10)
      .mockResolvedValueOnce(4)
      .mockResolvedValueOnce(20)
      .mockResolvedValueOnce(12)
      .mockResolvedValueOnce(30)
      .mockResolvedValueOnce(5)
      .mockResolvedValueOnce(15)
      .mockResolvedValueOnce(40);

    const result = await handler.execute(new GetOverviewQuery());

    expect(result).toEqual({
      users: 10,
      talents: 4,
      quests: 20,
      openQuests: 12,
      applications: 30,
      organisations: 5,
      recommendations: 15,
      matches: 40
    });
  });

  it('throws BadRequestException when a count fails', async () => {
    repository.count.mockRejectedValueOnce(new Error('database unavailable'));

    const promise = handler.execute(new GetOverviewQuery());

    await expect(promise).rejects.toThrow(BadRequestException);
    await expect(promise).rejects.toThrow('Statistiques introuvables');
  });
});
