import { Controller, Get, Query } from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import { Roles } from '@/modules/auth/decorators';
import { RoleEnum } from '@/modules/auth/enums';
import { AuditLog } from '../entities/audit-log.entity';
import { IFilterAuditLog } from '../interfaces';
import { GetAuditLogQuery } from '../queries';

@Controller('admin/audit-log')
@Roles([RoleEnum.ADMIN])
export class AuditController {
  constructor(private readonly queryBus: QueryBus) {}

  @Get()
  findAll(@Query() query: IFilterAuditLog): Promise<[AuditLog[], number]> {
    return this.queryBus.execute(new GetAuditLogQuery(query));
  }
}
