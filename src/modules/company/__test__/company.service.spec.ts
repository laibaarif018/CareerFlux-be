import { Test, TestingModule } from '@nestjs/testing';
import { CompanyService } from '../company.service';
import { getModelToken } from '@nestjs/mongoose';
import { Company } from '../../company/schemas/company.schema';
import { User } from './schemas/user.schema';
import { CloudinaryService } from '../../config/cloudinary';

describe('CompanyService', () => {
  let service: CompanyService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CompanyService,
        {
          provide: getModelToken(Company.name),
          useValue: {},
        },
        {
          provide: getModelToken(User.name),
          useValue: {},
        },
        {
          provide: CloudinaryService,
          useValue: {},
        },
      ],
    }).compile();

    service = module.get<CompanyService>(CompanyService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
