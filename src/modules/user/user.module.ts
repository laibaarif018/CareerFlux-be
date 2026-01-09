import { Module } from '@nestjs/common';
import { UserService } from './user.service';
import { UserController } from './user.controller';
import { MongooseModule } from '@nestjs/mongoose';
import { User, UserSchema } from './schemas/user.schema';
import { JobSeeker, JobSeekerSchema } from './schemas/jobseeker.schema ';
import { Resume, ResumeSchema } from '../resume/resume.schema';
import { CompanyModule } from '../company/company.module';


@Module({
   imports: [
      MongooseModule.forFeature([
         { name: User.name, schema: UserSchema },
         { name: JobSeeker.name, schema: JobSeekerSchema },
         { name: Resume.name, schema: ResumeSchema },
      ]),
      CompanyModule,
   ],
   exports: [UserService, MongooseModule],
   controllers: [UserController],
   providers: [UserService],
})
export class UserModule {}
