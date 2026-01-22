import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from '../auth.service';
import { JwtService } from '@nestjs/jwt';
import { UserService } from '../../user/user.service';
import { getModelToken } from '@nestjs/mongoose';
import { User } from '../../user/schemas/user.schema';
import { JobSeeker } from '../../user/schemas/jobseeker.schema ';
import { Resume } from '../../resume/schema/resume.schema';
import { CompanyService } from '../../company/company.service';
import { CloudinaryService } from '../../../config/cloudinary';

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: JwtService,
          useValue: {},
        },
        {
          provide: UserService,
          useValue: {},
        },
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

    service = module.get<AuthService>(AuthService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
