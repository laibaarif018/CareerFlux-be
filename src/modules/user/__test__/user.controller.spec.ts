import { Test, TestingModule } from '@nestjs/testing';
import { UserController } from '../user.controller';
import { UserService } from '../user.service';
import { getModelToken } from '@nestjs/mongoose';
import { User } from '../schemas/user.schema';
import { JobSeeker } from '../schemas/jobseeker.schema ';
import { Resume } from '../../resume/schema/resume.schema';
import { CompanyService } from '../../company/company.service';
import { CloudinaryService } from '../../../config/cloudinary';

describe('UserController', () => {
  let controller: UserController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [UserController],
      providers: [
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

    controller = module.get<UserController>(UserController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
