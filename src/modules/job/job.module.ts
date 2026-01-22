import { Module } from '@nestjs/common';
import { JobService } from './job.service';
import { JobController } from './job.controller';
import { Job, JobSchema } from './schemas/job.schema';
import { MongooseModule } from '@nestjs/mongoose';
import { Company, CompanySchema } from '../company/schemas/company.schema';
import { JobSeeker, JobSeekerSchema } from '../user/schemas/jobseeker.schema ';
import { Resume, ResumeSchema } from '../resume/schema/resume.schema';
import { User, UserSchema } from '../user/schemas/user.schema';
import { ActivityModule } from '../activity/activity.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Job.name, schema: JobSchema },
      { name: Company.name, schema: CompanySchema },
      { name: JobSeeker.name, schema: JobSeekerSchema },
      { name: Resume.name, schema: ResumeSchema },
      { name: User.name, schema: UserSchema },
    ]),
    ActivityModule,
  ],
  controllers: [JobController],
  providers: [JobService],
  exports: [JobService],
})
export class JobModule {}
