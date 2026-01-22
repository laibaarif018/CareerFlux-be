import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Resume } from '../../resume/schema/resume.schema';
import { OpenRouterService } from '../../open-router/open-router.service';

@Injectable()
export class ResumeParsingHandler {
  constructor(
    @InjectModel(Resume.name) private resumeModel: Model<Resume>,
    private openRouterService: OpenRouterService,
  ) {}

  async handle(payload: any): Promise<any> {
    const { resumeId, rawText } = payload;

    if (!resumeId || !rawText) {
      throw new Error('Missing required payload fields: resumeId, rawText');
    }

    // Parse the resume using the OpenRouter service
    const parsedData = await this.openRouterService.parseResume(rawText);
    console.log("type of parsed data", typeof parsedData)
    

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
  }
}