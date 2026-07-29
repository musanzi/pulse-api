import { BadRequestException, Logger } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { mockDependency } from '@/shared/helpers';
import { GetQuestAnalyticsQuery } from '../impl';
import { GetQuestAnalyticsHandler } from '../handlers/get-quest-analytics.handler';

describe('GetQuestAnalyticsHandler', () => {
  let queryBuilder: { select: jest.Mock; addSelect: jest.Mock; groupBy: jest.Mock; getRawMany: jest.Mock };
  let repository: { count: jest.Mock; createQueryBuilder: jest.Mock };
  let dataSource: jest.Mocked<Pick<DataSource, 'getRepository'>>;
  let handler: GetQuestAnalyticsHandler;
  let loggerErrorSpy: jest.SpyInstance;

  beforeEach(() => {
    queryBuilder = {
      select: jest.fn().mockReturnThis(),
      addSelect: jest.fn().mockReturnThis(),
      groupBy: jest.fn().mockReturnThis(),
      getRawMany: jest.fn()
    };
    repository = { count: jest.fn(), createQueryBuilder: jest.fn().mockReturnValue(queryBuilder) };
    dataSource = { getRepository: jest.fn().mockReturnValue(repository) };
    handler = new GetQuestAnalyticsHandler(mockDependency<DataSource>(dataSource));
    loggerErrorSpy = jest.spyOn(Logger.prototype, 'error').mockImplementation();
  });

  afterEach(() => {
    loggerErrorSpy.mockRestore();
  });

  it('groups quests by status and domain, and reports the total', async () => {
    // Call order: byStatus, byDomain, count
    queryBuilder.getRawMany
      .mockResolvedValueOnce([
        { key: 'OPEN', count: '8' },
        { key: 'DRAFT', count: '2' }
      ])
      .mockResolvedValueOnce([
        { key: 'CODING', count: '6' },
        { key: 'FINANCE', count: '4' }
      ]);
    repository.count.mockResolvedValueOnce(10);

    const result = await handler.execute(new GetQuestAnalyticsQuery());

    expect(result).toEqual({
      total: 10,
      byStatus: { OPEN: 8, DRAFT: 2 },
      byDomain: { CODING: 6, FINANCE: 4 }
    });
    expect(queryBuilder.groupBy).toHaveBeenCalledWith('quest.status');
    expect(queryBuilder.groupBy).toHaveBeenCalledWith('quest.domain');
  });

  it('throws BadRequestException when the aggregation fails', async () => {
    queryBuilder.getRawMany.mockRejectedValueOnce(new Error('database unavailable'));

    const promise = handler.execute(new GetQuestAnalyticsQuery());

    await expect(promise).rejects.toThrow(BadRequestException);
    await expect(promise).rejects.toThrow('Statistiques introuvables');
  });
});
