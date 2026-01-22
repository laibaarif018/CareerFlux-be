import {
  Controller,
  Post,
  UploadedFile,
  UseInterceptors,
  Req,
  UseGuards,
  Get,
  Query,
  Param,
  Delete,
  BadRequestException,
  Patch,
  Put,
  HttpStatus,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ResumeService } from './resume.service';
import { CloudinaryService } from '../../config/cloudinary';
import { pdfMulterConfig } from '../../config/multer';
import { JwtAuthGuard } from '../auth/jwt/jwt.auth.gaurd';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Resume } from './schema/resume.schema';
import { IResponse } from 'src/utils/IResponse';

@UseGuards(JwtAuthGuard)
@Controller('resume')
export class ResumeController {
  constructor(
    private resumeService: ResumeService,
    private cloudinaryService: CloudinaryService,
    @InjectModel(Resume.name) private resumeModel: Model<Resume>,
  ) {}

  @Post('upload')
  @UseInterceptors(FileInterceptor('file', pdfMulterConfig))
  async uploadResume(@UploadedFile() file: Express.Multer.File, @Req() req) {
    console.log('in controlleer');
    const userId = req.user.sub;
    console.log('userId', userId);
    const folder = `CareerFlux/resumes/${userId}`;
    const cloudinaryResult = await this.cloudinaryService.uploadFile(
      file,
      folder,
    );
    console.log('cloudinary result', cloudinaryResult);
    const result = await this.resumeService.handleUpload(
      cloudinaryResult,
      userId,
      file.originalname, // Pass the original file name
    );

    return {
      statusCode: HttpStatus.OK,
      message: 'Resume uploaded successfully',
      payload: result,
    };
  }

  @Get('my-resumes')
  async getMyResumes(
    @Req() req,
    @Query('page') page: number,
    @Query('limit') limit: number,
  ) {
    const userid = req.user.sub;
    return this.resumeService.allUserResumes(userid, page, limit);
  }
  @Get(':id/parsed')
  async getResumeWithParsedData(@Param('id') resumeId: string) {
    const parsedData =
      await this.resumeService.getResumeWithParsedData(resumeId);

    return {
      statusCode: HttpStatus.OK,
      message: 'Successfully retrieved the data',
      payload: parsedData,
    };
  }

  @Get(':resumeId/status')
  async getResumeStatus(@Param('resumeId') resumeId: string) {
    const resume = await this.resumeService.getResumeStatus(resumeId);

    return {
      statusCode: 200,
      message: 'Parsing status retrieved successfully',
      payload: {
        resumeId: resume.resumeId,
        parsingStatus: resume.parsingStatus,
      },
    };
  }

  @Get('total/:userId')
  async getTotalResumes(@Param('userId') userId: string) {
    const total = await this.resumeService.totalResume(userId);
    return {
      statusCode: HttpStatus.OK,
      message: 'Resumes counted successfully',
      payload: {
        totalResumes: total,
      },
    };
  }

  @Delete(':id')
  async deleteResume(@Param('id') resumeId: string, @Req() req) {
    const userId = req.user.sub;
    const result = await this.resumeService.deleteResume(resumeId, userId);

    return {
      statusCode: 200,
      message: 'Resume deleted successfully',
      payload: {
        resumeId: result.resumeId,
        fileName: result.fileName,
      },
    };
  }
  @Post(':resumeId/analyze')
  async analyzeResume(@Param('resumeId') resumeId: string, @Req() req) {
    const userId = req.user.sub;

    // Check if the resume belongs to the user
    const resume = await this.getResumeById(resumeId);
    if (resume.userId.toString() !== userId) {
      throw new BadRequestException('You can only analyze your own resume');
    }

    const result = await this.resumeService.analyzeResume(resumeId);

    return {
      statusCode: 200,
      message: 'Resume analysis has been queued successfully',
      payload: result,
    };
  }

  @Get(':resumeId/analysis-status')
  async getAnalysisStatus(@Param('resumeId') resumeId: string, @Req() req) {
    const userId = req.user.sub;

    // Check if the resume belongs to the user
    const resume = await this.getResumeById(resumeId);
    if (resume.userId.toString() !== userId) {
      throw new BadRequestException(
        'You can only check analysis status for your own resume',
      );
    }

    const result = await this.resumeService.getAnalysisStatus(resumeId);

    return {
      statusCode: 200,
      message: 'Analysis status retrieved successfully',
      payload: result,
    };
  }

  @Get(':resumeId/analysis')
  async getAnalysisResults(@Param('resumeId') resumeId: string, @Req() req) {
    const userId = req.user.sub;

    // Check if the resume belongs to the user
    const resume = await this.getResumeById(resumeId);
    if (resume.userId.toString() !== userId) {
      throw new BadRequestException(
        'You can only view analysis results for your own resume',
      );
    }

    const result = await this.resumeService.getAnalysisResults(resumeId);

    return {
      statusCode: 200,
      message: 'Analysis results retrieved successfully',
      payload: result,
    };
  }

  private async getResumeById(resumeId: string) {
    const resume = await this.resumeModel.findById(resumeId);
    if (!resume) {
      throw new BadRequestException('Resume not found');
    }
    return resume;
  }

  @Put(':id/set-primary')
  async setAsPrimary(@Param('id') resumeId: string, @Req() req) {
    const userId = req.user.sub;
    const result = await this.resumeService.setAsPrimaryResume(
      resumeId,
      userId,
    );

    return {
      statusCode: HttpStatus.OK,
      message: 'Resume set as primary successfully',
      payload: {
        resumeId: result.resumeId,
        fileName: result.fileName,
        isOnlyResume: result.isOnlyResume,
      },
    };
  }
  @Get('best-score')
  async getBestResumeScore(@Req() req) {
    const userId = req.user.sub;

    const score = await this.resumeService.getBestResume(userId);
    console.log('best score in controller', score);
    return {
      statusCode: HttpStatus.OK,
      message: 'Best resume score retrieved successfully',
      payload: score,
    };
  }
}
