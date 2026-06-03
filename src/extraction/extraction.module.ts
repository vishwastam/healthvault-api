import { Module } from '@nestjs/common';
import { ExtractionService } from './extraction.service';
import { ExtractionController } from './extraction.controller';

@Module({
  providers: [ExtractionService],
  exports: [ExtractionService],
  controllers: [ExtractionController],
})
export class ExtractionModule {}
