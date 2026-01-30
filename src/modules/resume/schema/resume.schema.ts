import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type ResumeDocument = HydratedDocument<Resume>;

export enum ParsingStatus {
  PENDING = 'pending',
  COMPLETED = 'completed',
  FAILED = 'failed',
}

@Schema()
export class Resume {
  @Prop({ required: true, ref: 'User' })
  userId: Types.ObjectId;

  @Prop()
  fileName: string;

  @Prop()
  fileUrl: string;

  @Prop()
  publicId: string;

  @Prop()
  rawText: string;

  @Prop({ type: Object })
  parsedData: any;

  @Prop({
    type: String,
    enum: ParsingStatus,
    default: ParsingStatus.PENDING,
  })
  parsingStatus: ParsingStatus;

  @Prop({ type: Types.ObjectId })
  parsingJobId?: Types.ObjectId;

  @Prop({ type: Types.ObjectId })
  analysisJobId?: Types.ObjectId;

  @Prop({ default: false })
  isPrimary: boolean;

  @Prop()
  latestScore: Number;

  @Prop({ type: Object })
  analysisResults: any;

  @Prop()
  createdAt: Date;

  @Prop({ default: 0 })
  totalResumes?: Number;
}

export const ResumeSchema = SchemaFactory.createForClass(Resume);

// Add indexes for commonly queried fields
ResumeSchema.index({ userId: 1 }); // For user resume lookups
ResumeSchema.index({ parsingStatus: 1 }); // For parsing status queries
ResumeSchema.index({ isPrimary: 1 }); // For primary resume queries
ResumeSchema.index({ createdAt: -1 }); // For chronological ordering
ResumeSchema.index({ userId: 1, createdAt: -1 }); // For user's resume history
ResumeSchema.index({ userId: 1, isPrimary: 1 }); // For user's primary resume lookup
ResumeSchema.index({ parsingJobId: 1 }); // For parsing job lookups
ResumeSchema.index({ analysisJobId: 1 }); // For analysis job lookups
