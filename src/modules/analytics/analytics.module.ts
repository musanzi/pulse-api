import { Module } from '@nestjs/common';
import { AnalyticsController } from './controllers/analytics.controller';
import { QueryHandlers } from './queries/handlers';

/**
 * AnalyticsModule — read-only aggregation queries for the admin dashboard.
 *
 * Reads across every module via the shared DataSource (entities are auto-loaded
 * from the dist glob), so it needs no TypeOrmModule.forFeature of its own.
 */
@Module({
  controllers: [AnalyticsController],
  providers: [...QueryHandlers]
})
export class AnalyticsModule {}
