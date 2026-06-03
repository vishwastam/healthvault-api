import { Module } from '@nestjs/common';
import { ReportsService } from './reports.service';
import { ReportsController } from './reports.controller';
import { S3Service } from './s3.service';
import { UsersModule } from '../users/users.module';
import { ExtractionModule } from '../extraction/extraction.module';

@Module({
  imports: [UsersModule, ExtractionModule],
  providers: [ReportsService, S3Service],
  controllers: [ReportsController],
})
export class ReportsModule {}
