import { BadRequestException, Logger } from '@nestjs/common';
import { Repository, SelectQueryBuilder } from 'typeorm';
import { mockDependency } from '@/shared/helpers';
import { AuditLog } from '../../entities/audit-log.entity';
import { GetAuditLogQuery } from '../impl';
import { GetAuditLogHandler } from '../handlers/get-audit-log.handler';

describe('GetAuditLogHandler', () => {
  let repository: jest.Mocked<Pick<Repository<AuditLog>, 'createQueryBuilder' | 'findAndCount'>>;
  let queryBuilder: jest.Mocked<
    Pick<SelectQueryBuilder<AuditLog>, 'orderBy' | 'andWhere' | 'skip' | 'take' | 'getManyAndCount'>
  >;
  let handler: GetAuditLogHandler;
  let loggerErrorSpy: jest.SpyInstance;

  const entries = [{ id: 'audit-1' }] as AuditLog[];

  beforeEach(() => {
    queryBuilder = {
      orderBy: jest.fn(),
      andWhere: jest.fn(),
      skip: jest.fn(),
      take: jest.fn(),
      getManyAndCount: jest.fn()
    };
    queryBuilder.orderBy.mockReturnValue(mockDependency<SelectQueryBuilder<AuditLog>>(queryBuilder));
    queryBuilder.andWhere.mockReturnValue(mockDependency<SelectQueryBuilder<AuditLog>>(queryBuilder));
    queryBuilder.skip.mockReturnValue(mockDependency<SelectQueryBuilder<AuditLog>>(queryBuilder));
    queryBuilder.take.mockReturnValue(mockDependency<SelectQueryBuilder<AuditLog>>(queryBuilder));
    repository = {
      createQueryBuilder: jest.fn().mockReturnValue(queryBuilder),
      findAndCount: jest.fn()
    };
    handler = new GetAuditLogHandler(mockDependency<Repository<AuditLog>>(repository));
    loggerErrorSpy = jest.spyOn(Logger.prototype, 'error').mockImplementation();
  });

  afterEach(() => {
    loggerErrorSpy.mockRestore();
  });

  it('returns the most recent entries when no params are provided', async () => {
    repository.findAndCount.mockResolvedValueOnce([entries, 1]);

    const result = await handler.execute(new GetAuditLogQuery({}));

    expect(result).toEqual([entries, 1]);
    expect(repository.findAndCount).toHaveBeenCalledWith({ order: { createdAt: 'DESC' }, take: 50 });
  });

  it('filters by userId with pagination', async () => {
    queryBuilder.getManyAndCount.mockResolvedValueOnce([entries, 1]);

    await handler.execute(new GetAuditLogQuery({ page: 2, limit: 10, userId: 'user-1' }));

    expect(queryBuilder.andWhere).toHaveBeenCalledWith('audit.userId = :userId', { userId: 'user-1' });
    expect(queryBuilder.skip).toHaveBeenCalledWith(10);
    expect(queryBuilder.take).toHaveBeenCalledWith(10);
  });

  it('throws BadRequestException when pagination params are invalid', async () => {
    const promise = handler.execute(new GetAuditLogQuery({ page: 0 }));

    await expect(promise).rejects.toThrow(BadRequestException);
    await expect(promise).rejects.toThrow('Les paramètres de pagination sont invalides');
  });

  it('throws BadRequestException when the lookup fails', async () => {
    repository.findAndCount.mockRejectedValueOnce(new Error('database unavailable'));

    const promise = handler.execute(new GetAuditLogQuery({}));

    await expect(promise).rejects.toThrow(BadRequestException);
    await expect(promise).rejects.toThrow("Journal d'audit introuvable");
  });
});
