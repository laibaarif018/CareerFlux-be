import { Test, TestingModule } from '@nestjs/testing';
import { ResumeService } from '../resume.service';
import { getModelToken } from '@nestjs/mongoose';
import { Resume } from '../schema/resume.schema';
import { QueueService } from '../../queue/queue.service';
import { CloudinaryService } from '../../../config/cloudinary';

describe('ResumeService', () => {
  let service: ResumeService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ResumeService,
        {
          provide: getModelToken(Resume.name),
          useValue: {},
        },
        {
          provide: QueueService,
          useValue: {},
        },
        {
          provide: CloudinaryService,
          useValue: {},
        },
      ],
    }).compile();

    service = module.get<ResumeService>(ResumeService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
