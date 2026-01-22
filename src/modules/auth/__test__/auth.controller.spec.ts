import { Test, TestingModule } from '@nestjs/testing';
import { AuthController } from '../auth.controller';
import { AuthService } from '../auth.service';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { UserService } from '../../user/user.service';
import { getModelToken } from '@nestjs/mongoose';
import { User } from '../../user/schemas/user.schema';
import { JobSeeker } from '../../user/schemas/jobseeker.schema ';
import { Resume } from '../../resume/schema/resume.schema';
import { CompanyService } from '../../company/company.service';
import { CloudinaryService } from '../../../config/cloudinary';

describe('AuthController', () => {
  let controller: AuthController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        {
          provide: AuthService,
          useValue: {},
        },
        {
          provide: ConfigService,
          useValue: {},
        },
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

    controller = module.get<AuthController>(AuthController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
