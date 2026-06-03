import { Controller, Get, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { ExtractionService } from './extraction.service';

@Controller('extraction')
@UseGuards(JwtAuthGuard)
export class ExtractionController {
  constructor(private readonly svc: ExtractionService) {}

  @Get('quality-report')
  getQualityReport() {
    return this.svc.getQualityReport();
  }
}
