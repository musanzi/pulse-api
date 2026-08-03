import { Query } from '@nestjs/cqrs';
import { AuditLog } from '../../entities/audit-log.entity';
import { IFilterAuditLog } from '../../interfaces';

export class GetAuditLogQuery extends Query<[AuditLog[], number]> {
  constructor(public readonly params: IFilterAuditLog = {}) {
    super();
  }
}
