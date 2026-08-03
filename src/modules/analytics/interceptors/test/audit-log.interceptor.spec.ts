import { CallHandler, ExecutionContext, Logger } from '@nestjs/common';
import { Repository } from 'typeorm';
import { lastValueFrom, of } from 'rxjs';
import { mockDependency } from '@/shared/helpers';
import { AuditLog } from '../../entities/audit-log.entity';
import { AuditLogInterceptor } from '../audit-log.interceptor';

interface IContextOptions {
  method: string;
  user?: { id: string };
  statusCode?: number;
  ip?: string;
  originalUrl?: string;
}

function makeContext(options: IContextOptions): ExecutionContext {
  return {
    switchToHttp: () => ({
      getRequest: () => ({
        method: options.method,
        user: options.user,
        originalUrl: options.originalUrl ?? '/quests',
        ip: options.ip ?? '127.0.0.1'
      }),
      getResponse: () => ({ statusCode: options.statusCode ?? 201 })
    })
  } as unknown as ExecutionContext;
}

describe('AuditLogInterceptor', () => {
  let repository: jest.Mocked<Pick<Repository<AuditLog>, 'create' | 'save'>>;
  let interceptor: AuditLogInterceptor;
  let callHandler: jest.Mocked<CallHandler>;
  let loggerErrorSpy: jest.SpyInstance;

  beforeEach(() => {
    repository = { create: jest.fn((value) => value as AuditLog), save: jest.fn().mockResolvedValue({}) };
    interceptor = new AuditLogInterceptor(mockDependency<Repository<AuditLog>>(repository));
    callHandler = { handle: jest.fn().mockReturnValue(of('result')) };
    loggerErrorSpy = jest.spyOn(Logger.prototype, 'error').mockImplementation();
  });

  afterEach(() => {
    loggerErrorSpy.mockRestore();
  });

  it('records a state-changing request made by an authenticated user', async () => {
    const context = makeContext({
      method: 'POST',
      user: { id: 'user-1' },
      statusCode: 201,
      originalUrl: '/quests'
    });

    await lastValueFrom(interceptor.intercept(context, callHandler));

    expect(repository.save).toHaveBeenCalledTimes(1);
    expect(repository.create).toHaveBeenCalledWith({
      userId: 'user-1',
      method: 'POST',
      path: '/quests',
      statusCode: 201,
      ipAddress: '127.0.0.1'
    });
  });

  it('does not record GET requests', async () => {
    const context = makeContext({ method: 'GET', user: { id: 'user-1' } });

    await lastValueFrom(interceptor.intercept(context, callHandler));

    expect(repository.save).not.toHaveBeenCalled();
  });

  it('does not record anonymous requests', async () => {
    const context = makeContext({ method: 'POST', user: undefined });

    await lastValueFrom(interceptor.intercept(context, callHandler));

    expect(repository.save).not.toHaveBeenCalled();
  });
});
