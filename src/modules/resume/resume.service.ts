import {
  Injectable,
  BadRequestException,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { PDFParse } from 'pdf-parse';
import { Resume, ParsingStatus } from './schema/resume.schema';
import { QueueService } from '../queue/queue.service';
import { CloudinaryService } from '../../config/cloudinary';
import { ActivityService } from '../activity/activity.service';
import { ActivityType } from '../activity/schema/activity.schema';

@Injectable()
export class ResumeService {
  private readonly logger = new Logger(ResumeService.name);

  constructor(
    @InjectModel(Resume.name) private resumeModel: Model<Resume>,
    private queueService: QueueService,
    private cloudinaryService: CloudinaryService,
    private activityService: ActivityService,
  ) {}

  async getResumeById(resumeId: string) {
    const resume = await this.resumeModel.findById(resumeId);
    if (!resume) {
      throw new BadRequestException('Resume not found');
    }
    return resume;
  }

  async handleUpload(file: any, userId: string, originalFileName?: string) {
    if (!file) {
      throw new BadRequestException('Resume file is required');
    }

    try {
      const rawText = await this.extractTextFromPdf(file.secure_url);
      const totalResumes = await this.resumeModel.countDocuments({
        userId: new Types.ObjectId(userId),
      });

      const resume = await this.resumeModel.create({
        userId: new Types.ObjectId(userId),
        fileName:
          originalFileName ||
          file.originalname ||
          file.filename ||
          'uploaded_resume.pdf',
        fileUrl: file.secure_url,
        publicId: file.public_id,
        rawText,
        parsedData: null,
        parsingStatus: ParsingStatus.PENDING,
        isPrimary: totalResumes === 0, // Set as primary if this is the first resume
        createdAt: new Date(),
      });

      // Add parsing job to the queue
      const queueItem = await this.queueService.addJob('resume-parsing', {
        resumeId: resume._id,
        rawText,
      });

      // Update the resume with the queue job ID
      await this.resumeModel.findByIdAndUpdate(resume._id, {
        parsingJobId: queueItem._id,
      });

      // Log the resume upload activity
      await this.activityService.logActivity(userId, {
        action: ActivityType.RESUME_UPLOADED,
        metadata: {
          resumeId: resume._id,
          fileName: resume.fileName,
        },
      });

      return {
        message: 'Resume uploaded successfully. Parsing in progress.',
        resumeId: resume._id,
        parsingJobId: queueItem._id,
        parsingStatus: resume.parsingStatus,
        parsedData: resume.parsedData,
        fileName: resume.fileName,
        totalResumes: resume.totalResumes,
      };
    } catch (error) {
      this.logger.error(`Resume upload failed for user: ${userId}, error: ${error.message}`);
      throw new BadRequestException('Resume upload failed');
    }
  }

  async extractTextFromPdf(url: string): Promise<any> {
    try {
      const parser = new PDFParse({ url });
      const result = await parser.getText();
      return result.text;
    } catch (error) {
      this.logger.error(`PDF extraction failed: ${error.message}`);
      throw new BadRequestException('Failed to extract text from PDF');
    }
  }

  async getResumeStatus(resumeId: string): Promise<any> {
    const resume = await this.resumeModel.findById(resumeId);
    if (!resume) {
      throw new BadRequestException('Resume not found');
    }

    return {
      resumeId: resume._id,
      parsingStatus: resume.parsingStatus,
      parsingJobId: resume.parsingJobId,
      fileName: resume.fileName,
    };
  }

  async getResumeWithParsedData(resumeId: string) {
    const resume = await this.resumeModel.findById(resumeId);
    if (!resume) {
      throw new BadRequestException('Resume not found');
    }

    if (resume.parsingStatus !== ParsingStatus.COMPLETED) {
      throw new BadRequestException(
        `Resume parsing is not completed. Current status: ${resume.parsingStatus}`,
      );
    }

    return {
      // resumeId: resume._id,
      // fileName: resume.fileName,
      // fileUrl: resume.fileUrl,
      parsedData: resume.parsedData,
      // parsingStatus: resume.parsingStatus,
    };
  }

  async allUserResumes(userId: string, page: number, limit: number) {
    page = Number(page) || 1;
    limit = Number(limit) || 10;
    const skip = (page - 1) * limit;

    const totalCount = await this.resumeModel.countDocuments({
      userId: new Types.ObjectId(userId),
    });
    // console.log("count",totalCount)

    const totalPages = Math.ceil(totalCount / limit);

    const resumes = await this.resumeModel
      .find({ userId: new Types.ObjectId(userId) })
      .select(
        'fileName fileUrl latestScore analysisResults isPrimary createdAt',
      )
      .skip(skip)
      .limit(limit)
      .sort({ createdAt: -1 })
      .lean();

    if (!resumes.length) throw new NotFoundException('No resumes found');

    const formattedResumes = resumes.map((resume) => {
      let score = resume.analysisResults?.ats_compatibility_score;

      return {
        resumeId: resume._id,
        fileName: resume.fileName,
        uploadedAt: resume.createdAt,
        latestScore: score ?? 'Not analyzed yet',
        fileUrl: resume.fileUrl,
        isPrimary: resume.isPrimary ?? false,
      };
    });

    return {
      payload: {
        resumes: {
          records: formattedResumes,
          PaginationResult: {
            page,
            limit,
            results: formattedResumes.length,
            totalPages,
            totalCount,
          },
        },
      },
    };
  }

  async totalResume(userId: string): Promise<number> {
    const count = await this.resumeModel.countDocuments({
      userId: new Types.ObjectId(userId),
    });
    return count;
  }

  async deleteResume(resumeId: string, userId: string) {
    const resume = await this.resumeModel.findOne({
      _id: resumeId,
      userId: new Types.ObjectId(userId),
    });
    if (!resume) {
      throw new NotFoundException(
        'Resume not found or does not belong to user',
      );
    }

    // Check if this resume was the primary one
    const wasPrimary = resume.isPrimary;

    // Delete the file from Cloudinary if it exists
    if (resume.publicId) {
      try {
        await this.cloudinaryService.deleteFile(resume.publicId, 'image');
      } catch (error) {
        console.error('Error deleting file from Cloudinary:', error);
      }
    }
    const deletedResume = await this.resumeModel.findByIdAndDelete(resumeId);

    if (!deletedResume) {
      throw new NotFoundException('Resume not found');
    }

    // If the deleted resume was the primary one, set another resume as primary if available
    if (wasPrimary) {
      // Find another resume for the user and set it as primary
      const nextResume = await this.resumeModel
        .findOne({
          userId: new Types.ObjectId(userId),
        })
        .sort({ createdAt: 1 }); // Pick the oldest remaining resume

      if (nextResume) {
        await this.resumeModel.updateOne(
          { _id: nextResume._id },
          { $set: { isPrimary: true } },
        );
      }
    }
    await this.activityService.logActivity(userId, {
      action: ActivityType.RESUME_DELETED,
      metadata: {
        resumeId: deletedResume._id,
        fileName: deletedResume.fileName,
      },
    });

    return {
      resumeId: deletedResume._id,
      fileName: deletedResume.fileName,
    };
  }

  //resume analysis
  async analyzeResume(resumeId: string) {
    const resume = await this.getResumeById(resumeId);

    if (resume.parsingStatus !== 'completed' || !resume.parsedData) {
      throw new BadRequestException(
        'Resume parsing is not completed or parsed data is not available',
      );
    }

    // Check if analysis has already been performed
    if (resume.analysisResults) {
      throw new BadRequestException(
        'Resume has already been analyzed. Re-analysis is not allowed.',
      );
    }

    const queueItem = await this.queueService.addJob('resume-analysis', {
      resumeId: resume._id,
    });
    await this.resumeModel.findByIdAndUpdate(resume._id, {
      analysisJobId: queueItem._id,
    });
    await this.activityService.logActivity(resume.userId.toString(), {
      action: ActivityType.RESUME_ANALYZED,
      metadata: {
        resumeId: resume._id,
        analysisJobId: queueItem._id,
      },
    });

    return {
      resumeId: resume._id,
      analysisJobId: queueItem._id,
    };
  }

  async getAnalysisStatus(resumeId: string): Promise<any> {
    const resume = await this.resumeModel.findById(resumeId);
    if (!resume) {
      throw new BadRequestException('Resume not found');
    }

    // Check if analysis results are already available
    if (resume.analysisResults) {
      return {
        resumeId: resume._id,
        analysisStatus: 'completed',
        analysisJobId: resume.analysisJobId,
        analysisResults: resume.analysisResults,
        overallScore: resume.latestScore,
      };
    }

    // If no analysis results, check the queue job status
    let analysisStatus = 'pending';
    if (resume.analysisJobId) {
      const queueItem = await this.queueService.getJobStatus(
        resume.analysisJobId.toString(),
      );
      if (queueItem) {
        analysisStatus = queueItem.status;
      }
    }

    return {
      resumeId: resume._id,
      analysisStatus,
      analysisJobId: resume.analysisJobId,
      fileName: resume.fileName,
    };
  }

  async getAnalysisResults(resumeId: string) {
    const resume = await this.getResumeById(resumeId);

    if (!resume.analysisResults) {
      throw new BadRequestException(
        'Resume analysis has not been performed yet',
      );
    }

    return {
      resumeId: resume._id,
      analysisResults: resume.analysisResults,
      overallScore: resume.latestScore,
    };
  }

  async setAsPrimaryResume(resumeId: string, userId: string) {
    // First, validate that the resume belongs to the user
    const resume = await this.resumeModel.findOne({
      _id: resumeId,
      userId: new Types.ObjectId(userId),
    });

    if (!resume) {
      throw new BadRequestException(
        'Resume not found or does not belong to user',
      );
    }

    // Count total resumes for the user
    const totalResumes = await this.resumeModel.countDocuments({
      userId: new Types.ObjectId(userId),
    });

    // If this resume is already the primary, return early
    if (resume.isPrimary) {
      return {
        resumeId: resume._id,
        fileName: resume.fileName,
        isOnlyResume: totalResumes === 1,
        message: 'Resume is already set as primary',
      };
    }

    // If this is the only resume, automatically set it as primary
    if (totalResumes === 1) {
      await this.resumeModel.updateOne(
        { _id: resumeId },
        { $set: { isPrimary: true } },
      );

      return {
        resumeId: resume._id,
        fileName: resume.fileName,
        isOnlyResume: true,
        message: 'Resume set as primary successfully (only resume)',
      };
    }

    // If user has multiple resumes, unset the current primary and set this one as primary
    await this.resumeModel.updateMany(
      {
        userId: new Types.ObjectId(userId),
        isPrimary: true,
      },
      { $set: { isPrimary: false } },
    );

    await this.resumeModel.updateOne(
      { _id: resumeId },
      { $set: { isPrimary: true } },
    );
    await this.activityService.logActivity(userId, {
      action: ActivityType.RESUME_PRIMARY_CHANGED,
      metadata: {
        resumeId: resume._id,
        fileName: resume.fileName,
      },
    });

    return {
      resumeId: resume._id,
      fileName: resume.fileName,
      isOnlyResume: false,
    };
  }

  async getBestResume(userId: string) {
    const resumes = await this.resumeModel
      .find({
        userId: new Types.ObjectId(userId),
        parsingStatus: 'completed',
        'analysisResults.ats_compatibility_score': { $exists: true },
      })
      .select('fileName analysisResults.ats_compatibility_score createdAt')
      .lean();

    if (!resumes.length) {
      return null;
    }

    let bestResume = resumes[0];

    for (const resume of resumes) {
      if (
        resume.analysisResults.ats_compatibility_score >
        bestResume.analysisResults.ats_compatibility_score
      ) {
        bestResume = resume;
      }
    }

    return {
      resumeId: bestResume._id,
      fileName: bestResume.fileName,
      atsScore: bestResume.analysisResults.ats_compatibility_score,
    };
  }
}
