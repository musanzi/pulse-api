import { BadRequestException, Logger } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { parsePaginationParams } from '@/shared/helpers';
import { AuditLog } from '../../entities/audit-log.entity';
import { GetAuditLogQuery } from '../impl/get-audit-log.query';

const DEFAULT_LIMIT = 50;

@QueryHandler(GetAuditLogQuery)
export class GetAuditLogHandler implements IQueryHandler<GetAuditLogQuery, [AuditLog[], number]> {
  private readonly logger = new Logger(GetAuditLogHandler.name);

  constructor(
    @InjectRepository(AuditLog)
    private readonly repository: Repository<AuditLog>
  ) {}

  async execute(query: GetAuditLogQuery): Promise<[AuditLog[], number]> {
    try {
      const { userId } = query.params;

      if (Object.keys(query.params).length === 0) {
        return await this.repository.findAndCount({
          order: { createdAt: 'DESC' },
          take: DEFAULT_LIMIT
        });
      }

      const { pageNumber, limitNumber } = parsePaginationParams(query.params);
      const queryBuilder = this.repository.createQueryBuilder('audit').orderBy('audit.createdAt', 'DESC');

      if (userId) queryBuilder.andWhere('audit.userId = :userId', { userId });

      return await queryBuilder
        .skip((pageNumber - 1) * limitNumber)
        .take(limitNumber)
        .getManyAndCount();
    } catch (error) {
      if (error instanceof BadRequestException) throw error;

      this.logger.error(
        `Get audit log failed params="${JSON.stringify(query.params)}": ${error instanceof Error ? error.message : String(error)}`
      );
      throw new BadRequestException("Journal d'audit introuvable");
    }
  }
}
