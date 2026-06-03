import {
  Controller, Post, Get, Delete, Put, Body, Param, Query,
  UseGuards, HttpCode, ParseIntPipe, DefaultValuePipe,
} from '@nestjs/common';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { ReportsService } from './reports.service';
import { GetUploadUrlDto, ConfirmUploadDto } from './reports.dto';
import type { User } from '../common/store';
import { ExtractionService } from '../extraction/extraction.service';

@Controller('reports')
@UseGuards(JwtAuthGuard)
export class ReportsController {
  constructor(
    private reportsService: ReportsService,
    private extractionService: ExtractionService,
  ) {}

  @Post('upload-url')
  getUploadUrl(@CurrentUser() user: User, @Body() dto: GetUploadUrlDto) {
    return this.reportsService.getUploadUrl(user, dto);
  }

  @Post(':id/confirm')
  @HttpCode(200)
  confirmUpload(
    @CurrentUser() user: User,
    @Param('id') id: string,
    @Body() dto: ConfirmUploadDto,
  ) {
    return this.reportsService.confirmUpload(user, id, dto);
  }

  @Get()
  getReports(
    @CurrentUser() user: User,
    @Query('memberId') memberId: string,
    @Query('category') category?: string,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page?: number,
    @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit?: number,
  ) {
    return this.reportsService.getReports(user, memberId, category, page, limit);
  }

  @Get(':id')
  getReport(@CurrentUser() user: User, @Param('id') id: string) {
    return this.reportsService.getReport(user, id);
  }

  @Delete(':id')
  deleteReport(@CurrentUser() user: User, @Param('id') id: string) {
    return this.reportsService.deleteReport(user, id);
  }

  @Post(':id/extract')
  @HttpCode(202)
  triggerExtraction(@CurrentUser() user: User, @Param('id') id: string) {
    // ownership check — throws if not found/owned
    this.reportsService.getReport(user, id);
    return this.extractionService.triggerExtraction(id);
  }

  @Get(':id/markers')
  getMarkers(@CurrentUser() user: User, @Param('id') id: string) {
    this.reportsService.getReport(user, id);
    return this.extractionService.getMarkers(id);
  }

  @Post(':id/markers/confirm')
  @HttpCode(200)
  confirmMarkers(@CurrentUser() user: User, @Param('id') id: string) {
    this.reportsService.getReport(user, id);
    return this.extractionService.confirmMarkers(id, user.userId);
  }

  @Put(':id/markers/:key')
  updateMarker(
    @CurrentUser() user: User,
    @Param('id') id: string,
    @Param('key') key: string,
    @Body() body: { value: number; unit?: string; refLow?: number; refHigh?: number },
  ) {
    this.reportsService.getReport(user, id);
    return this.extractionService.updateMarker(id, key, body.value, body.unit, body.refLow, body.refHigh);
  }
}
