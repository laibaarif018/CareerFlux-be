import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { QueueItem, JobStatus, JobPriority } from './queue-item.schema';

@Injectable()
export class QueueService {
  constructor(@InjectModel(QueueItem.name) private queueItemModel: Model<QueueItem>) {}

  async addJob(jobType: string, payload: any, priority: JobPriority = JobPriority.NORMAL): Promise<QueueItem> {
    const newJob = new this.queueItemModel({
      jobType,
      payload,
      priority,
    });
    return await newJob.save();
  }

  async getNextPendingJob(jobType?: string): Promise<QueueItem | null> {
    const query: any = { status: JobStatus.PENDING };
    if (jobType) {
      query.jobType = jobType;
    }

    // Sort by priority (HIGH > NORMAL > LOW) and then by creation date
    return await this.queueItemModel.findOne(query)
      .sort({
        priority: -1,  // HIGH priority first
        createdAt: 1   // Older jobs first within same priority
      })
      .exec();
  }

  async updateJobStatus(
    jobId: string,
    status: JobStatus,
    result?: any,
    error?: string,
  ): Promise<QueueItem | null> {
    const updateData: any = {
      status,
      updatedAt: new Date(),
    };

    if (result !== undefined) {
      updateData.result = result;
    }

    if (error !== undefined) {
      updateData.error = error;
    }

    if (status === JobStatus.COMPLETED || status === JobStatus.FAILED) {
      updateData.processedAt = new Date();
    }

    return await this.queueItemModel.findByIdAndUpdate(
      jobId,
      updateData,
      { new: true },
    ).exec();
  }

  async incrementJobAttempts(jobId: string): Promise<QueueItem | null> {
    return await this.queueItemModel.findByIdAndUpdate(
      jobId,
      {
        $inc: { attempts: 1 },
        updatedAt: new Date(),
      },
      { new: true },
    ).exec();
  }

  async getJobStatus(jobId: string): Promise<QueueItem | null> {
    return await this.queueItemModel.findById(jobId).exec();
  }

  async getJobsByStatus(status: JobStatus, jobType?: string): Promise<QueueItem[]> {
    const query: any = { status };
    if (jobType) {
      query.jobType = jobType;
    }
    return await this.queueItemModel.find(query).exec();
  }

  async markJobAsProcessing(jobId: string): Promise<QueueItem | null> {
    return await this.updateJobStatus(jobId, JobStatus.PROCESSING);
  }
}