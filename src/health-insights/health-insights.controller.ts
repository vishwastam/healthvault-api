import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { HealthInsightsService } from './health-insights.service';

@Controller('health-insights')
@UseGuards(JwtAuthGuard)
export class HealthInsightsController {
  constructor(private readonly svc: HealthInsightsService) {}

  /** List all users — for the dropdown selector */
  @Get('users')
  listUsers() {
    return this.svc.listUsers();
  }

  /** Full panel + report data for one user */
  @Get('users/:id/panels')
  getUserPanels(@Param('id') id: string) {
    return this.svc.getUserPanels(id);
  }

  /** Wellness score, alert list, quick stats */
  @Get('users/:id/summary')
  getUserSummary(@Param('id') id: string) {
    return this.svc.getUserSummary(id);
  }

  /** Up to 4 key marker trend series */
  @Get('users/:id/trends')
  getUserTrends(@Param('id') id: string) {
    return this.svc.getUserTrends(id);
  }

  /** Population benchmark: % of same-gender users with this marker normal */
  @Get('benchmark')
  getBenchmark(
    @Query('marker') marker: string,
    @Query('gender') gender: string,
  ) {
    return this.svc.getBenchmark(marker, gender);
  }

  /** All marker benchmarks for a given gender — one call instead of N */
  @Get('benchmark-table')
  getBenchmarkTable(@Query('gender') gender: string) {
    return this.svc.getBenchmarkTable(gender);
  }
}
