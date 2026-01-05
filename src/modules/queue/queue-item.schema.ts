import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type QueueItemDocument = Document & QueueItem;

export enum JobStatus {
  PENDING = 'pending',
  PROCESSING = 'processing',
  COMPLETED = 'completed',
  FAILED = 'failed',
}

export enum JobPriority {
  LOW = 'low',
  NORMAL = 'normal',
  HIGH = 'high',
}

@Schema({ timestamps: true })
export class QueueItem extends Document {
  @Prop({ required: true })
  jobType: string;

  @Prop({ type: Object, required: true })
  payload: any;

  @Prop({
    type: String,
    enum: JobStatus,
    default: JobStatus.PENDING
  })
  status: JobStatus;

  @Prop({
    type: String,
    enum: JobPriority,
    default: JobPriority.NORMAL
  })
  priority: JobPriority;

  @Prop({ default: 0 })
  attempts: number;

  @Prop({ default: 3 })
  maxAttempts: number;

  @Prop()
  error?: string;

  @Prop({ type: Object })
  result?: any;

  @Prop()
  processedAt?: Date;
}

export const QueueItemSchema = SchemaFactory.createForClass(QueueItem);

// Add indexes for efficient querying
QueueItemSchema.index({ status: 1, priority: -1, createdAt: 1 });
QueueItemSchema.index({ jobType: 1, status: 1 });