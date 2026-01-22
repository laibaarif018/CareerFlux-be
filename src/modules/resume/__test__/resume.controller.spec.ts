import { Test, TestingModule } from '@nestjs/testing';
import { ResumeController } from '../resume.controller';
import { ResumeService } from '../resume.service';
import { CloudinaryService } from '../../../config/cloudinary';
import { getModelToken } from '@nestjs/mongoose';
import { Resume } from '../schema/resume.schema';
import { QueueService } from '../../queue/queue.service';

describe('ResumeController', () => {
  let controller: ResumeController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ResumeController],
      providers: [
        {
          provide: ResumeService,
          useValue: {},
        },
        {
          provide: CloudinaryService,
          useValue: {},
        },
        {
          provide: getModelToken(Resume.name),
          useValue: {},
        },
        {
          provide: QueueService,
          useValue: {},
        },
      ],
    }).compile();

    controller = module.get<ResumeController>(ResumeController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
