import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type JobDocument = HydratedDocument<Job>;

@Schema({ timestamps: true })
export class Job {
  @Prop({ required: true })
  title: string;

  @Prop({ required: true })
  description: string;

  @Prop({ type: Types.ObjectId, required: true, ref: 'Company' })
  companyId: Types.ObjectId;

  @Prop({ required: true })
  companyName: string;

  @Prop({ required: true })
  location: string;

  @Prop({ required: true, enum: ['Entry', 'Mid', 'Senior', 'Lead'] })
  experienceLevel: string;

  @Prop({ required: true, enum: ['Full-time', 'Part-time', 'Contract'] })
  jobType: string;

  @Prop({ required: true, min: 0 })
  minSalary: number;

  @Prop({ required: true, min: 0 })
  maxSalary: number;

  @Prop({ type: [String], default: [] })
  skills: string[];

  @Prop({ type: [String], default: [] })
  qualifications: string[];

  @Prop({ default: true })
  isActive: boolean;

  @Prop({
    type: [
      {
        userId: { type: Types.ObjectId, ref: 'User', required: true },
        resumeId: { type: Types.ObjectId, ref: 'Resume', required: true },
        resumeScore: { type: Number, default: 0 },
        appliedAt: { type: Date, default: Date.now },
      },
    ],
    default: [],
  })
  applicants: {
    userId: Types.ObjectId;
    resumeId: Types.ObjectId;
    resumeScore: number;
    appliedAt: Date;
  }[];
}

export const JobSchema = SchemaFactory.createForClass(Job);

// Add indexes for commonly queried fields
JobSchema.index({ companyId: 1 }); // For company job listings
JobSchema.index({ isActive: 1 }); // For active job filtering
JobSchema.index({ experienceLevel: 1 }); // For experience level filtering
JobSchema.index({ jobType: 1 }); // For job type filtering
JobSchema.index({ location: 1 }); // For location-based searches
JobSchema.index({ skills: 1 }); // For skill-based searches
JobSchema.index({ createdAt: -1 }); // For chronological ordering
JobSchema.index({ companyId: 1, isActive: 1 }); // For company's active jobs
JobSchema.index({ title: 'text', description: 'text', skills: 'text' }); // For text search
