import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export enum ActivityType {
  VIEWED_JOB = 'viewed_job',
  SAVED_JOB = 'saved_job',
  APPLIED_JOB = 'applied_job',
  RESUME_UPLOADED = 'resume_uploaded',
  RESUME_ANALYZED = 'resume_analyzed',
  RESUME_DELETED = 'resume_deleted',
  RESUME_PRIMARY_CHANGED = 'resume_primary_changed',
  PROFILE_UPDATED = 'profile_updated',
   JOB_SAVED = 'job_saved',
  JOB_UNSAVED = 'job_unsaved'
}


@Schema({ timestamps: true }) // automatically adds createdAt and updatedAt
export class Activity extends Document {
  @Prop({ type: Types.ObjectId, required: true, ref: 'User' })
  userId: Types.ObjectId; // Reference to the JobSeeker

  @Prop({ type: String, enum: ActivityType, required: true })
  action: ActivityType;

  @Prop({ type: Types.ObjectId, ref: 'Job', required: false })
  jobId?: Types.ObjectId; // Optional, only for job-related actions

  @Prop({ type: Object, required: false })
  metadata?: Record<string, any>; // Optional extra info, like resume details
}

export const ActivitySchema = SchemaFactory.createForClass(Activity);

// Add indexes for commonly queried fields
ActivitySchema.index({ userId: 1 }); // For user activity lookups
ActivitySchema.index({ action: 1 }); // For action-based queries
ActivitySchema.index({ userId: 1, createdAt: -1 }); // For user's recent activities
ActivitySchema.index({ userId: 1, action: 1 }); // For user's specific action queries
ActivitySchema.index({ createdAt: -1 }); // For chronological ordering of activities