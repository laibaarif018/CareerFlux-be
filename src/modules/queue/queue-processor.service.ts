import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { QueueService } from './queue.service';
import { QueueItem, JobStatus } from './queue-item.schema';
import { ResumeParsingHandler } from './handlers/resume-parsing.handler';
import { ResumeAnalysisHandler } from './handlers/resume-analysis.handler';

@Injectable()
export class QueueProcessorService implements OnModuleInit {
  private readonly logger = new Logger(QueueProcessorService.name);
  private isProcessing = false;

  constructor(
    private queueService: QueueService,
    private resumeParsingHandler: ResumeParsingHandler,
    private resumeAnalysisHandler: ResumeAnalysisHandler,
  ) {}

  async onModuleInit() {
    this.logger.log('Queue Processor Service initialized');
    // Start processing jobs after a short delay to allow other services to initialize
    setTimeout(() => this.startProcessing(), 2000);
  }

  private startProcessing() {
    this.processJobs();
  }

  private async processJobs(): Promise<void> {
    if (this.isProcessing) {
      // If already processing, schedule next check after a delay
      setTimeout(() => this.processJobs(), 100); // Reduced delay for better responsiveness
      return;
    }

    try {
      this.isProcessing = true;

      // Get the next pending job
      const job = await this.queueService.getNextPendingJob();

      if (job) {
        await this.processJob(job);
      } else {
        // No jobs available, wait before checking again
        await this.delay(500); // Reduced delay when no jobs are available
      }
    } catch (error) {
      this.logger.error(`Error in job processing loop: ${error.message}`);
    } finally {
      this.isProcessing = false;
      // Schedule next processing cycle
      setImmediate(() => this.processJobs());
    }
  }

  private async processJob(job: QueueItem): Promise<void> {
    try {
      // Mark job as processing
      await this.queueService.markJobAsProcessing(job._id.toString());

      let result: any;
      let error: string | undefined;

      // Route job to appropriate handler based on job type
      switch (job.jobType) {
        case 'resume-parsing':
          result = await this.resumeParsingHandler.handle(job.payload);
          break;
        case 'resume-analysis':
          result = await this.resumeAnalysisHandler.handle(job.payload);
          break;
        default:
          error = `Unknown job type: ${job.jobType}`;
          this.logger.error(error);
      }

      if (error) {
        // Job failed due to unknown type
        await this.queueService.updateJobStatus(
          job._id.toString(),
          JobStatus.FAILED,
          null,
          error,
        );
      } else {
        // Job completed successfully
        await this.queueService.updateJobStatus(
          job._id.toString(),
          JobStatus.COMPLETED,
          result,
        );
      }
    } catch (error) {
      this.logger.error(`Error processing job ${job._id}: ${error.message}`);

      // Increment attempts
      const updatedJob = await this.queueService.incrementJobAttempts(job._id.toString());

      if (updatedJob && updatedJob.attempts >= updatedJob.maxAttempts) {
        // Max attempts reached, mark as failed
        await this.queueService.updateJobStatus(
          job._id.toString(),
          JobStatus.FAILED,
          null,
          error.message,
        );
      } else {
        // Reset status to pending for retry
        await this.queueService.updateJobStatus(
          job._id.toString(),
          JobStatus.PENDING,
        );
      }
    }
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}