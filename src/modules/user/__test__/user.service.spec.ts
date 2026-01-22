import { Test, TestingModule } from '@nestjs/testing';
import { UserService } from '../user.service';
import { getModelToken } from '@nestjs/mongoose';
import { User } from '../schemas/user.schema';
import { JobSeeker } from '../schemas/jobseeker.schema ';
import { Resume } from '../../resume/schema/resume.schema';
import { CompanyService } from '../../company/company.service';
import { CloudinaryService } from '../../../config/cloudinary';

describe('UserService', () => {
  let service: UserService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UserService,
        {
          provide: getModelToken(User.name),
          useValue: {},
        },
        {
          provide: getModelToken(JobSeeker.name),
          useValue: {},
        },
        {
          provide: getModelToken(Resume.name),
          useValue: {},
        },
        {
          provide: CompanyService,
          useValue: {},
        },
        {
          provide: CloudinaryService,
          useValue: {},
        },
      ],
    }).compile();

    service = module.get<UserService>(UserService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
