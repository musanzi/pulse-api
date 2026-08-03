import { BadRequestException, Logger } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { mockDependency } from '@/shared/helpers';
import { GetEngagementAnalyticsQuery } from '../impl';
import { GetEngagementAnalyticsHandler } from '../handlers/get-engagement-analytics.handler';

describe('GetEngagementAnalyticsHandler', () => {
  let queryBuilder: { select: jest.Mock; addSelect: jest.Mock; groupBy: jest.Mock; getRawMany: jest.Mock };
  let repository: { count: jest.Mock; createQueryBuilder: jest.Mock };
  let dataSource: jest.Mocked<Pick<DataSource, 'getRepository'>>;
  let handler: GetEngagementAnalyticsHandler;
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
    handler = new GetEngagementAnalyticsHandler(mockDependency<DataSource>(dataSource));
    loggerErrorSpy = jest.spyOn(Logger.prototype, 'error').mockImplementation();
  });

  afterEach(() => {
    loggerErrorSpy.mockRestore();
  });

  it('reports recommendation, feedback and match engagement', async () => {
    // count order: recommendations, matches
    repository.count.mockResolvedValueOnce(12).mockResolvedValueOnce(30);
    // getRawMany order: recommendationsByStatus, feedbackByType
    queryBuilder.getRawMany
      .mockResolvedValueOnce([
        { key: 'SUGGESTED', count: '7' },
        { key: 'ACCEPTED', count: '5' }
      ])
      .mockResolvedValueOnce([
        { key: 'HELPFUL', count: '4' },
        { key: 'TOO_HARD', count: '1' }
      ]);

    const result = await handler.execute(new GetEngagementAnalyticsQuery());

    expect(result).toEqual({
      recommendations: 12,
      recommendationsByStatus: { SUGGESTED: 7, ACCEPTED: 5 },
      feedbackByType: { HELPFUL: 4, TOO_HARD: 1 },
      matches: 30
    });
  });

  it('throws BadRequestException when the aggregation fails', async () => {
    repository.count.mockRejectedValueOnce(new Error('database unavailable'));

    const promise = handler.execute(new GetEngagementAnalyticsQuery());

    await expect(promise).rejects.toThrow(BadRequestException);
    await expect(promise).rejects.toThrow('Statistiques introuvables');
  });
});
