import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ResumeController } from './resume.controller';
import { ResumeService } from './resume.service';
import { Resume, ResumeSchema } from './resume.schema';
import { OpenRouterService } from '../open-router/open-router.service';
import { CloudinaryService } from 'src/config/cloudinary';
import { QueueModule } from '../queue/queue.module';
import { QueueService } from '../queue/queue.service';
import { QueueItem, QueueItemSchema } from '../queue/queue-item.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
            { name: QueueItem.name, schema: QueueItemSchema },
      { name: Resume.name, schema: ResumeSchema },
    ]),
    
  ],
  controllers: [ResumeController],
  providers: [ResumeService, OpenRouterService, CloudinaryService, QueueService],
})
export class ResumeModule {}
