import { BadRequestException, Logger } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { mockDependency } from '@/shared/helpers';
import { GetApplicationAnalyticsQuery } from '../impl';
import { GetApplicationAnalyticsHandler } from '../handlers/get-application-analytics.handler';

describe('GetApplicationAnalyticsHandler', () => {
  let queryBuilder: { select: jest.Mock; addSelect: jest.Mock; groupBy: jest.Mock; getRawMany: jest.Mock };
  let repository: { count: jest.Mock; createQueryBuilder: jest.Mock };
  let dataSource: jest.Mocked<Pick<DataSource, 'getRepository'>>;
  let handler: GetApplicationAnalyticsHandler;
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
    handler = new GetApplicationAnalyticsHandler(mockDependency<DataSource>(dataSource));
    loggerErrorSpy = jest.spyOn(Logger.prototype, 'error').mockImplementation();
  });

  afterEach(() => {
    loggerErrorSpy.mockRestore();
  });

  it('computes the acceptance rate from accepted vs rejected', async () => {
    queryBuilder.getRawMany.mockResolvedValueOnce([
      { key: 'ACCEPTED', count: '3' },
      { key: 'REJECTED', count: '1' },
      { key: 'PENDING', count: '6' }
    ]);
    repository.count.mockResolvedValueOnce(10);

    const result = await handler.execute(new GetApplicationAnalyticsQuery());

    expect(result.total).toBe(10);
    expect(result.byStatus).toEqual({ ACCEPTED: 3, REJECTED: 1, PENDING: 6 });
    expect(result.acceptanceRate).toBe(0.75); // 3 / (3 + 1)
  });

  it('reports a 0 acceptance rate when nothing has been decided', async () => {
    queryBuilder.getRawMany.mockResolvedValueOnce([{ key: 'PENDING', count: '4' }]);
    repository.count.mockResolvedValueOnce(4);

    const result = await handler.execute(new GetApplicationAnalyticsQuery());

    expect(result.acceptanceRate).toBe(0);
  });

  it('throws BadRequestException when the aggregation fails', async () => {
    queryBuilder.getRawMany.mockRejectedValueOnce(new Error('database unavailable'));

    const promise = handler.execute(new GetApplicationAnalyticsQuery());

    await expect(promise).rejects.toThrow(BadRequestException);
    await expect(promise).rejects.toThrow('Statistiques introuvables');
  });
});
