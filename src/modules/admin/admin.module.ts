import { Module } from '@nestjs/common';
import { StatsModule } from '../stats/stats.module';
import { AnalyticsModule } from '../analytics/analytics.module';

/**
 * Product Module 4 — Admin & Analytics Dashboard.
 * Program oversight, usage metrics, and reporting for administrators.
 *
 * Groups the technical modules: Stats (basic counts) and Analytics (dashboard
 * aggregations across all modules).
 * TODO: add AchievementsModule, NotificationsModule and audit when built.
 */
@Module({
  imports: [StatsModule, AnalyticsModule]
})
export class AdminModule {}
