import {
  Controller, Post, Get, Delete, Body, Param, Query,
  UseGuards, HttpCode, ParseIntPipe, DefaultValuePipe, Optional,
} from '@nestjs/common';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { ReportsService } from './reports.service';
import { GetUploadUrlDto, ConfirmUploadDto } from './reports.dto';
import type { User } from '../common/store';

@Controller('reports')
@UseGuards(JwtAuthGuard)
export class ReportsController {
  constructor(private reportsService: ReportsService) {}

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
}
