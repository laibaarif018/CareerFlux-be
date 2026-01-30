import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Model } from 'mongoose';
import { UserService } from '../user.service';
import { User } from '../../../user/schemas/user.schema';
import { JobSeeker } from '../../../user/schemas/jobseeker.schema ';
import { Resume } from '../../../resume/schema/resume.schema';
import { CompanyService } from '../../../company/company.service';
import { ActivityService } from '../../../activity/activity.service';

describe('UserService', () => {
  let service: UserService;
  let userModel: Model<User>;
  let jobSeekerModel: Model<JobSeeker>;
  let resumeModel: Model<Resume>;

  const mockUser = {
    _id: 'user-id',
    email: 'test@example.com',
    name: 'Test User',
    role: 'jobseeker',
  };

  const mockJobSeeker = {
    _id: 'jobseeker-id',
    userId: 'user-id',
  };

  const mockUserModel = {
    findOne: jest.fn(),
    findById: jest.fn(),
    findByIdAndUpdate: jest.fn(),
    findByIdAndDelete: jest.fn(),
    create: jest.fn(),
    aggregate: jest.fn(),
  };

  const mockJobSeekerModel = {
    findOne: jest.fn(),
    findOneAndUpdate: jest.fn(),
    deleteOne: jest.fn(),
    create: jest.fn(),
  };

  const mockResumeModel = {
    deleteMany: jest.fn(),
    findOne: jest.fn(),
  };

  const mockCompanyService = {
    create: jest.fn(),
    deleteCompany: jest.fn(),
  };

  const mockActivityService = {
    logActivity: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UserService,
        {
          provide: getModelToken(User.name),
          useValue: mockUserModel,
        },
        {
          provide: getModelToken(JobSeeker.name),
          useValue: mockJobSeekerModel,
        },
        {
          provide: getModelToken(Resume.name),
          useValue: mockResumeModel,
        },
        {
          provide: CompanyService,
          useValue: mockCompanyService,
        },
        {
          provide: ActivityService,
          useValue: mockActivityService,
        },
      ],
    }).compile();

    service = module.get<UserService>(UserService);
    userModel = module.get<Model<User>>(getModelToken(User.name));
    jobSeekerModel = module.get<Model<JobSeeker>>(getModelToken(JobSeeker.name));
    resumeModel = module.get<Model<Resume>>(getModelToken(Resume.name));
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findUser', () => {
    it('should return user and jobseeker for jobseeker role', async () => {
      const userId = 'user-id';
      mockUserModel.findById.mockResolvedValueOnce({ ...mockUser, role: 'jobseeker' });
      mockJobSeekerModel.findOne.mockResolvedValueOnce(mockJobSeeker);

      const result = await service.findUser(userId);

      expect(result).toEqual({
        user: { ...mockUser, role: 'jobseeker' },
        jobSeeker: mockJobSeeker,
      });
    });

    it('should return user only for company role', async () => {
      const userId = 'user-id';
      mockUserModel.findById.mockResolvedValueOnce({ ...mockUser, role: 'company' });

      const result = await service.findUser(userId);

      expect(result).toEqual({
        user: { ...mockUser, role: 'company' },
      });
    });

    it('should throw NotFoundException if user not found', async () => {
      const userId = 'nonexistent-id';
      mockUserModel.findById.mockResolvedValueOnce(null);

      await expect(service.findUser(userId)).rejects.toThrow(NotFoundException);
    });
  });

  describe('getProfile', () => {
    it('should return user and jobseeker for jobseeker role', async () => {
      const userId = 'user-id';
      mockUserModel.findById.mockResolvedValueOnce({ ...mockUser, role: 'jobseeker' });
      mockJobSeekerModel.findOne.mockResolvedValueOnce(mockJobSeeker);

      const result = await service.getProfile(userId);

      expect(result).toEqual({
        user: { ...mockUser, role: 'jobseeker' },
        jobSeeker: mockJobSeeker,
      });
    });

    it('should throw NotFoundException if user not found', async () => {
      const userId = 'nonexistent-id';
      mockUserModel.findById.mockResolvedValueOnce(null);

      await expect(service.getProfile(userId)).rejects.toThrow(NotFoundException);
    });
  });

  describe('deleteUser', () => {
    it('should delete jobseeker data if user is jobseeker', async () => {
      const userId = 'user-id';
      mockUserModel.findById.mockResolvedValueOnce({ ...mockUser, role: 'jobseeker' });

      await service.deleteUser(userId);

      expect(jobSeekerModel.deleteOne).toHaveBeenCalledWith({ userId: mockUser._id });
      expect(resumeModel.deleteMany).toHaveBeenCalledWith({ userId: mockUser._id });
      expect(userModel.findByIdAndDelete).toHaveBeenCalledWith(expect.anything());
    });

    it('should delete company if user is company', async () => {
      const userId = 'user-id';
      mockUserModel.findById.mockResolvedValueOnce({ ...mockUser, role: 'company' });

      await service.deleteUser(userId);

      expect(mockCompanyService.deleteCompany).toHaveBeenCalledWith(mockUser._id);
      expect(userModel.findByIdAndDelete).toHaveBeenCalledWith(expect.anything());
    });
  });
});