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
