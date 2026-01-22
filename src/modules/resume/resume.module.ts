import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ResumeController } from './resume.controller';
import { ResumeService } from './resume.service';
import { Resume, ResumeSchema } from './schema/resume.schema';
import { OpenRouterService } from '../open-router/open-router.service';
import { CloudinaryService } from 'src/config/cloudinary';
import { QueueService } from '../queue/queue.service';
import { QueueItem, QueueItemSchema } from '../queue/queue-item.schema';
import { ActivityService } from '../activity/activity.service';
import { Activity, ActivitySchema } from '../activity/schema/activity.schema';
import { ActivityModule } from '../activity/activity.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: QueueItem.name, schema: QueueItemSchema },
      { name: Resume.name, schema: ResumeSchema },
    ]),
    ActivityModule,
  ],
  controllers: [ResumeController],
  providers: [
    ResumeService,
    OpenRouterService,
    CloudinaryService,
    QueueService,
  ],
})
export class ResumeModule {}
