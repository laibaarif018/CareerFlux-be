import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Model } from 'mongoose';
import { ResumeService } from '../resume.service';
import { Resume } from '../../../resume/schema/resume.schema';
import { QueueService } from '../../../queue/queue.service';
import { CloudinaryService } from '../../../../config/cloudinary';
import { ActivityService } from '../../../activity/activity.service';

describe('ResumeService', () => {
  let service: ResumeService;
  let resumeModel: Model<Resume>;

  const mockResume = {
    _id: 'resume-id',
    userId: 'user-id',
    fileName: 'test-resume.pdf',
    fileUrl: 'https://example.com/resume.pdf',
    publicId: 'public-id',
    rawText: 'Sample resume text',
    parsedData: { name: 'John Doe' },
    parsingStatus: 'completed',
    isPrimary: true,
    createdAt: new Date(),
  };

  const mockResumeModel = {
    findById: jest.fn(),
    findByIdAndUpdate: jest.fn(),
    findByIdAndDelete: jest.fn(),
    create: jest.fn(),
    find: jest.fn(),
    countDocuments: jest.fn(),
    findOne: jest.fn(),
    updateOne: jest.fn(),
    updateMany: jest.fn(),
  };

  const mockQueueService = {
    addJob: jest.fn().mockResolvedValue({ _id: 'queue-job-id' }),
    getJobStatus: jest.fn(),
  };

  const mockCloudinaryService = {
    deleteFile: jest.fn(),
  };

  const mockActivityService = {
    logActivity: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ResumeService,
        {
          provide: getModelToken(Resume.name),
          useValue: mockResumeModel,
        },
        {
          provide: QueueService,
          useValue: mockQueueService,
        },
        {
          provide: CloudinaryService,
          useValue: mockCloudinaryService,
        },
        {
          provide: ActivityService,
          useValue: mockActivityService,
        },
      ],
    }).compile();

    service = module.get<ResumeService>(ResumeService);
    resumeModel = module.get<Model<Resume>>(getModelToken(Resume.name));
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getResumeById', () => {
    it('should return resume if found', async () => {
      const resumeId = 'resume-id';
      mockResumeModel.findById.mockResolvedValueOnce(mockResume);

      const result = await service.getResumeById(resumeId);

      expect(result).toEqual(mockResume);
    });

    it('should throw BadRequestException if resume not found', async () => {
      const resumeId = 'nonexistent-id';
      mockResumeModel.findById.mockResolvedValueOnce(null);

      await expect(service.getResumeById(resumeId)).rejects.toThrow(BadRequestException);
    });
  });

  describe('getResumeWithParsedData', () => {
    it('should return parsed data if parsing is completed', async () => {
      const resumeId = 'resume-id';
      mockResumeModel.findById.mockResolvedValueOnce({
        ...mockResume,
        parsingStatus: 'completed',
      });

      const result = await service.getResumeWithParsedData(resumeId);

      expect(result).toEqual({
        parsedData: mockResume.parsedData,
      });
    });

    it('should throw BadRequestException if parsing is not completed', async () => {
      const resumeId = 'resume-id';
      mockResumeModel.findById.mockResolvedValueOnce({
        ...mockResume,
        parsingStatus: 'pending',
      });

      await expect(service.getResumeWithParsedData(resumeId)).rejects.toThrow(BadRequestException);
    });
  });

  describe('deleteResume', () => {
    it('should delete resume and update primary status if it was primary', async () => {
      const resumeId = 'resume-id';
      const userId = 'user-id';
      
      mockResumeModel.findOne.mockResolvedValueOnce({
        ...mockResume,
        isPrimary: true,
      });
      
      mockResumeModel.findByIdAndDelete.mockResolvedValueOnce(mockResume);
      mockResumeModel.findOne.mockResolvedValueOnce(null); // No other resume to set as primary

      await service.deleteResume(resumeId, userId);

      expect(resumeModel.findByIdAndDelete).toHaveBeenCalledWith(resumeId);
      expect(mockCloudinaryService.deleteFile).toHaveBeenCalledWith(mockResume.publicId, 'image');
    });

    it('should throw NotFoundException if resume does not belong to user', async () => {
      const resumeId = 'resume-id';
      const userId = 'user-id';
      
      mockResumeModel.findOne.mockResolvedValueOnce(null);

      await expect(service.deleteResume(resumeId, userId)).rejects.toThrow(NotFoundException);
    });
  });

  describe('setAsPrimaryResume', () => {
    it('should set resume as primary and unset others', async () => {
      const resumeId = 'resume-id';
      const userId = 'user-id';
      
      mockResumeModel.findOne.mockResolvedValueOnce({
        ...mockResume,
        isPrimary: false,
      });
      
      mockResumeModel.countDocuments.mockResolvedValueOnce(2); // Multiple resumes
      
      await service.setAsPrimaryResume(resumeId, userId);

      expect(mockResumeModel.updateMany).toHaveBeenCalledWith(
        {
          userId: expect.anything(),
          isPrimary: true,
        },
        { $set: { isPrimary: false } },
      );
      
      expect(mockResumeModel.updateOne).toHaveBeenCalledWith(
        { _id: resumeId },
        { $set: { isPrimary: true } },
      );
    });

    it('should return early if resume is already primary', async () => {
      const resumeId = 'resume-id';
      const userId = 'user-id';
      
      mockResumeModel.findOne.mockResolvedValueOnce({
        ...mockResume,
        isPrimary: true,
      });
      
      mockResumeModel.countDocuments.mockResolvedValueOnce(1);

      const result = await service.setAsPrimaryResume(resumeId, userId);

      expect(result).toEqual({
        resumeId: mockResume._id,
        fileName: mockResume.fileName,
        isOnlyResume: true,
        message: 'Resume is already set as primary',
      });
    });
  });
});