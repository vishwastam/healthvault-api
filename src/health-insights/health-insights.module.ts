import { Module } from '@nestjs/common';
import { HealthInsightsController } from './health-insights.controller';
import { HealthInsightsService } from './health-insights.service';

@Module({
  controllers: [HealthInsightsController],
  providers: [HealthInsightsService],
})
export class HealthInsightsModule {}
