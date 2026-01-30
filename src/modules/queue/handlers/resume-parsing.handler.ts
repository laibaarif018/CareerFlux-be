import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Resume } from '../../resume/schema/resume.schema';
import { OpenRouterService } from '../../open-router/open-router.service';

@Injectable()
export class ResumeParsingHandler {
  private readonly logger = new Logger(ResumeParsingHandler.name);

  constructor(
    @InjectModel(Resume.name) private resumeModel: Model<Resume>,
    private openRouterService: OpenRouterService,
  ) {}

  async handle(payload: any): Promise<any> {
    const { resumeId, rawText } = payload;

    if (!resumeId || !rawText) {
      throw new Error('Missing required payload fields: resumeId, rawText');
    }

    try {
      // Parse the resume using the OpenRouter service
      const parsedData = await this.openRouterService.parseResume(rawText);

      // Update the resume record with parsed data
      await this.resumeModel.findByIdAndUpdate(
        resumeId,
        {
          parsedData: JSON.parse(parsedData),
          parsingStatus: 'completed'
        },
        { new: true },
      );

      return { resumeId, parsedData };
    } catch (error) {
      this.logger.error(`Resume parsing failed for resume ID: ${resumeId}, error: ${error.message}`);

      // Update status to failed
      await this.resumeModel.findByIdAndUpdate(
        resumeId,
        {
          parsingStatus: 'failed',
          error: error.message
        },
        { new: true },
      );

      throw error;
    }
  }
}