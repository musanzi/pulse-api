import { Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AnalyticsController } from './controllers/analytics.controller';
import { AuditController } from './controllers/audit.controller';
import { AuditLog } from './entities/audit-log.entity';
import { AuditLogInterceptor } from './interceptors/audit-log.interceptor';
import { QueryHandlers } from './queries/handlers';

/**
 * AnalyticsModule — the admin dashboard's read side plus the audit trail.
 *
 * The analytics queries read across every module via the shared DataSource
 * (entities auto-load from the dist glob). The AuditLog table is the one thing
 * this module owns, hence the single TypeOrmModule.forFeature.
 *
 * AuditLogInterceptor is registered as a global APP_INTERCEPTOR here, so it
 * records state-changing requests across the whole application.
 */
@Module({
  imports: [TypeOrmModule.forFeature([AuditLog])],
  controllers: [AnalyticsController, AuditController],
  providers: [...QueryHandlers, { provide: APP_INTERCEPTOR, useClass: AuditLogInterceptor }]
})
export class AnalyticsModule {}
