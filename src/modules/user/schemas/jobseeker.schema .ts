import { Schema, Prop, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type JobSeekerDocument = HydratedDocument<JobSeeker>;

@Schema({ timestamps: true, collection: 'job_seekers' })
export class JobSeeker {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true, unique: true })
  userId: Types.ObjectId;

  @Prop()
  phoneNumber?: string;

  @Prop()
  location?: string;

  @Prop({ enum: ['fresher', 'junior', 'mid', 'senior'] })
  experienceLevel?: 'fresher' | 'junior' | 'mid' | 'senior';

  @Prop({ type: [String], default: [] })
  preferredRoles: string[];

  @Prop({ type: [String], default: [] })
  preferredIndustries: string[];

  @Prop({ type: [String], default: [] })
  preferredLocations: string[];

  @Prop()
  minimumSalaryExpected?: number;

  @Prop({ type: Types.ObjectId, ref: 'Resume' })
  primaryResumeId?: Types.ObjectId;

  @Prop({ type: [Types.ObjectId], ref: 'Job', default: [] })
  savedJobs: Types.ObjectId[];
}

export const JobSeekerSchema = SchemaFactory.createForClass(JobSeeker);


