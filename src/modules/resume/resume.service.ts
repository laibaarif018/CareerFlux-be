import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { PDFParse } from 'pdf-parse';
import { Resume, ParsingStatus } from './resume.schema';
import { QueueService } from '../queue/queue.service';
import { CloudinaryService } from '../../config/cloudinary';
import { OpenRouterService } from '../open-router/open-router.service';
import { AnalysiseDto } from './dto/analysis.dto';

@Injectable()
export class ResumeService {
  constructor(
    @InjectModel(Resume.name) private resumeModel: Model<Resume>,
    private queueService: QueueService,
    private cloudinaryService: CloudinaryService,
    private openRouterService: OpenRouterService,
  ) {}


  async getResumeById(resumeId:string) {
    const resume = await this.resumeModel.findById(resumeId);
    if (!resume) {
      throw new BadRequestException('Resume not found');
    }
    return resume;
  }


  async handleUpload(file: any, userId: string, originalFileName?: string) {
    console.log('inside upload resume');

    if (!file) {
      throw new BadRequestException('Resume file is required');
    }
    console.log('Secure Url', file.secure_url);

    const rawText = await this.extractTextFromPdf(file.secure_url);
    console.log('raw text', rawText);

    // Create resume record with initial status
    const resume = await this.resumeModel.create({
      userId,
      fileName: originalFileName || file.originalname || file.filename || 'uploaded_resume.pdf',
      fileUrl: file.secure_url,
      publicId: file.public_id,
      rawText,
      parsedData: null,
      parsingStatus: ParsingStatus.PENDING,
      isPrimary: false,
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

    return {
      message: 'Resume uploaded successfully. Parsing in progress.',
      resumeId: resume._id,
      parsingJobId: queueItem._id,
      parsingStatus: resume.parsingStatus,
      parsedData: resume.parsedData,
      fileName: resume.fileName,
      totalResumes: resume.totalResumes,
    };
  }

  async extractTextFromPdf(url: string): Promise<any> {
    try {
      console.log('in pdf extract function');
      const parser = new PDFParse({ url });
      console.log('parser', parser);
      const result = await parser.getText();
      console.log('result', result);
      return result.text;
    } catch (error) {
      console.error('PDF extraction error:', error);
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
      user: userId,
    });
    // console.log("count",totalCount)

    const totalPages = Math.ceil(totalCount / limit);

    const resumes = await this.resumeModel
      .find({ userId: userId })
      .select('fileName fileUrl latestScore analysisResults createdAt')
      .skip(skip)
      .limit(limit)
      .sort({ createdAt: -1 })
      .lean();

    if (!resumes.length) throw new NotFoundException('No resumes found');

    const formattedResumes = resumes.map((resume) => {
      let score = resume.latestScore;

      return {
        fileName: resume.fileName,
        uploadedAt: resume.createdAt,
        latestScore: score ?? 'Not analyzed yet',
        fileUrl: resume.fileUrl,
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
    const count = await this.resumeModel.countDocuments({ userId });
    return count;
  }

  async deleteResume(resumeId: string, userId: string) {
    const resume = await this.resumeModel.findOne({ _id: resumeId, userId });
    if (!resume) {
      throw new NotFoundException(
        'Resume not found or does not belong to user',
      );
    }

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
    return {
      resumeId: deletedResume._id,
      fileName: deletedResume.fileName,
    };
  }

  //resume analysis
  async analyzeResume(resumeId: string) {
    const resume = await this.getResumeById(resumeId);

    if (resume.parsingStatus !== 'completed' || !resume.parsedData) {
      throw new BadRequestException('Resume parsing is not completed or parsed data is not available');
    }

    // Check if analysis has already been performed
    if (resume.analysisResults) {
      throw new BadRequestException('Resume has already been analyzed. Re-analysis is not allowed.');
    }

    const queueItem = await this.queueService.addJob('resume-analysis', {
      resumeId: resume._id,
    });
    await this.resumeModel.findByIdAndUpdate(resume._id, {
      analysisJobId: queueItem._id,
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
      const queueItem = await this.queueService.getJobStatus(resume.analysisJobId.toString());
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
      throw new BadRequestException('Resume analysis has not been performed yet');
    }

    return {
      resumeId: resume._id,
      analysisResults: resume.analysisResults,
      overallScore: resume.latestScore,
    };
  }

}
