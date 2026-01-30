import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Resume } from '../../resume/schema/resume.schema';
import { OpenRouterService } from '../../open-router/open-router.service';
import { encode } from '@toon-format/toon';

@Injectable()
export class ResumeAnalysisHandler {
  private readonly logger = new Logger(ResumeAnalysisHandler.name);

  constructor(
    @InjectModel(Resume.name) private resumeModel: Model<Resume>,
    private openRouterService: OpenRouterService,
  ) {}

  async handle(payload: any): Promise<any> {
    const { resumeId } = payload;

    if (!resumeId) {
      throw new Error('Missing required payload field: resumeId');
    }

    // Get the resume document
    const resume = await this.resumeModel.findById(resumeId);
    if (!resume) {
      throw new Error(`Resume with ID ${resumeId} not found`);
    }

    if (resume.parsingStatus !== 'completed' || !resume.parsedData) {
      throw new BadRequestException(
        'Resume parsing is not completed or parsed data is not available',
      );
    }

    // Prepare resume data for analysis
    const resumeData = {
      name: resume.parsedData.name,
      email: resume.parsedData.email,
      phone: resume.parsedData.phone,
      skills: resume.parsedData.skills,
      experience: resume.parsedData.experience,
      education: resume.parsedData.education,
      projects: resume.parsedData.projects,
      certifications: resume.parsedData.certifications,
    };

    const toonData = encode(resumeData);

    // Perform the analysis using the OpenRouter service
    const analysisResult = await this.openRouterService.analyzeResume(toonData);

    // Check if analysisResult is a string and parse it if needed
    let parsedAnalysisResult;
    if (typeof analysisResult === 'string') {
      try {
        parsedAnalysisResult = JSON.parse(analysisResult);
      } catch (error) {
        this.logger.error(`Failed to parse analysis result: ${error.message}`);
        throw new Error(`Failed to parse analysis result: ${error.message}`);
      }
    } else {
      parsedAnalysisResult = analysisResult;
    }

    // Update the resume with analysis results
    await this.resumeModel.findByIdAndUpdate(resumeId, {
      analysisResults: parsedAnalysisResult,
      latestScore: parsedAnalysisResult.ats_compatibility_score, // Using the correct field name
    });

    return {
      resumeId,
      analysisResults: parsedAnalysisResult,
      overallScore: parsedAnalysisResult.ats_compatibility_score, // Using the correct field name
    };
  }
}
