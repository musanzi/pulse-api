import { CallHandler, ExecutionContext, Injectable, Logger, NestInterceptor } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Request, Response } from 'express';
import { Observable, tap } from 'rxjs';
import { Repository } from 'typeorm';
import { User } from '@/modules/users/entities/user.entity';
import { AuditLog } from '../entities/audit-log.entity';

/**
 * Records one audit row per state-changing request made by an authenticated
 * user. Registered as a global APP_INTERCEPTOR, so it covers every module.
 */
@Injectable()
export class AuditLogInterceptor implements NestInterceptor {
  private readonly logger = new Logger(AuditLogInterceptor.name);

  constructor(
    @InjectRepository(AuditLog)
    private readonly repository: Repository<AuditLog>
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<Request & { user?: User }>();
    const { method } = request;
    const user = request.user;

    // Reads and anonymous requests are not part of the admin audit trail.
    if (method === 'GET' || !user) {
      return next.handle();
    }

    return next.handle().pipe(
      tap(() => {
        const response = context.switchToHttp().getResponse<Response>();
        this.record(user.id, method, request.originalUrl ?? request.url, response.statusCode, request.ip);
      })
    );
  }

  private record(userId: string, method: string, path: string, statusCode: number, ipAddress?: string): void {
    // Fire-and-forget: an audit write must never delay or break the response.
    this.repository
      .save(this.repository.create({ userId, method, path, statusCode, ipAddress }))
      .catch((error) =>
        this.logger.error(`Audit log write failed: ${error instanceof Error ? error.message : String(error)}`)
      );
  }
}
