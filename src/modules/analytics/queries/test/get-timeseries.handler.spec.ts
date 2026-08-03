import { BadRequestException, Logger } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { mockDependency } from '@/shared/helpers';
import { Application } from '@/modules/applications/entities/application.entity';
import { User } from '@/modules/users/entities/user.entity';
import { AnalyticsMetric, AnalyticsPeriod } from '../../enums';
import { GetTimeseriesQuery } from '../impl';
import { GetTimeseriesHandler } from '../handlers/get-timeseries.handler';

describe('GetTimeseriesHandler', () => {
  let queryBuilder: {
    select: jest.Mock;
    addSelect: jest.Mock;
    setParameters: jest.Mock;
    groupBy: jest.Mock;
    orderBy: jest.Mock;
    getRawMany: jest.Mock;
  };
  let repository: { createQueryBuilder: jest.Mock };
  let dataSource: jest.Mocked<Pick<DataSource, 'getRepository'>>;
  let handler: GetTimeseriesHandler;
  let loggerErrorSpy: jest.SpyInstance;

  beforeEach(() => {
    queryBuilder = {
      select: jest.fn().mockReturnThis(),
      addSelect: jest.fn().mockReturnThis(),
      setParameters: jest.fn().mockReturnThis(),
      groupBy: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      getRawMany: jest.fn()
    };
    repository = { createQueryBuilder: jest.fn().mockReturnValue(queryBuilder) };
    dataSource = { getRepository: jest.fn().mockReturnValue(repository) };
    handler = new GetTimeseriesHandler(mockDependency<DataSource>(dataSource));
    loggerErrorSpy = jest.spyOn(Logger.prototype, 'error').mockImplementation();
  });

  afterEach(() => {
    loggerErrorSpy.mockRestore();
  });

  it('counts signups per period, from the User table', async () => {
    queryBuilder.getRawMany.mockResolvedValueOnce([
      { bucket: '2026-01-01', count: '3' },
      { bucket: '2026-01-08', count: '5' }
    ]);

    const result = await handler.execute(new GetTimeseriesQuery(AnalyticsMetric.SIGNUPS, AnalyticsPeriod.WEEK));

    expect(dataSource.getRepository).toHaveBeenCalledWith(User);
    expect(result).toEqual([
      { period: '2026-01-01', count: 3 },
      { period: '2026-01-08', count: 5 }
    ]);
    expect(queryBuilder.setParameters).toHaveBeenCalledWith({ period: AnalyticsPeriod.WEEK });
  });

  it('counts applications per period, from the Application table', async () => {
    queryBuilder.getRawMany.mockResolvedValueOnce([{ bucket: '2026-01', count: '9' }]);

    await handler.execute(new GetTimeseriesQuery(AnalyticsMetric.APPLICATIONS, AnalyticsPeriod.MONTH));

    expect(dataSource.getRepository).toHaveBeenCalledWith(Application);
  });

  it('throws BadRequestException when the query fails', async () => {
    queryBuilder.getRawMany.mockRejectedValueOnce(new Error('database unavailable'));

    const promise = handler.execute(new GetTimeseriesQuery(AnalyticsMetric.SIGNUPS, AnalyticsPeriod.DAY));

    await expect(promise).rejects.toThrow(BadRequestException);
    await expect(promise).rejects.toThrow('Statistiques introuvables');
  });
});
