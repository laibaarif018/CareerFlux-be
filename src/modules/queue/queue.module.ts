import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { QueueItem, QueueItemSchema } from './queue-item.schema';
import { QueueService } from './queue.service';
import { QueueProcessorService } from './queue-processor.service';
import { ResumeParsingHandler } from './handlers/resume-parsing.handler';
import { ResumeAnalysisHandler } from './handlers/resume-analysis.handler';
import { OpenRouterService } from '../open-router/open-router.service';
import { ResumeModule } from '../resume/resume.module';
import { Resume, ResumeSchema } from '../resume/schema/resume.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: QueueItem.name, schema: QueueItemSchema },
      { name: Resume.name, schema: ResumeSchema },
    ]),
    ResumeModule,
  ],
  providers: [
    QueueService,
    QueueProcessorService,
    ResumeParsingHandler,
    ResumeAnalysisHandler,
    OpenRouterService,
  ],
  exports: [
    QueueService,
    QueueProcessorService,
  ],
})
export class QueueModule {}