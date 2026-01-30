import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, isValidObjectId, Types } from 'mongoose';
import { User, UserDocument } from './schemas/user.schema';
import { JobSeeker, JobSeekerDocument } from './schemas/jobseeker.schema ';
import { UserDto } from './dto/user.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { Role } from '../auth/roles/role.enum';
import { CompanyService } from '../company/company.service';
import { Resume, ResumeDocument } from '../resume/schema/resume.schema';
import { ActivityService } from '../activity/activity.service';
import { ActivityType } from '../activity/schema/activity.schema';
@Injectable()
export class UserService {
  private readonly logger = new Logger(UserService.name);
  constructor(
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    @InjectModel(JobSeeker.name)
    private jobSeekerModel: Model<JobSeekerDocument>,
    @InjectModel(Resume.name) private resumeModel: Model<ResumeDocument>,
    private companyService: CompanyService,
    private activityService: ActivityService,
  ) {}

  async create(createUserDto: UserDto): Promise<User> {
    const savedUser = await this.userModel.create(createUserDto);

    if (createUserDto.role === Role.JOBSEEKER) {
      await this.jobSeekerModel.create({
        userId: savedUser._id,
      });
    }
    if (createUserDto.role === Role.COMPANY) {
      await this.companyService.create(savedUser._id);
    }

    return savedUser;
  }

  async getAllJobSeekers() {
    return this.userModel.aggregate([
      // Only job seekers
      {
        $match: {
          role: 'jobseeker',
          isActive: true,
        },
      },

      //  Jobseeker profile
      {
        $lookup: {
          from: 'job_seekers',
          localField: '_id',
          foreignField: 'userId',
          as: 'jobseekerProfile',
        },
      },
      { $unwind: '$jobseekerProfile' },

      //  Primary resume only
      {
        $lookup: {
          from: 'resumes',
          let: { userId: '$_id' },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ['$userId', '$$userId'] },
                    { $eq: ['$isPrimary', true] },
                  ],
                },
              },
            },
          ],
          as: 'primaryResume',
        },
      },
      {
        $unwind: {
          path: '$primaryResume',
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $addFields: {
          resumeScore: {
            $ifNull: [
              '$primaryResume.analysisResults.ats_compatibility_score',
              0,
            ],
          },
          resumeSummary: '$primaryResume.analysisResults.analysis.summary',
        },
      },
      {
        $project: {
          password: 0,
          verificationCode: 0,
          primaryResume: 0,
        },
      },
    ]);
  }

  async findUser(identifier: string) {
    const query = isValidObjectId(identifier)
      ? { _id: new Types.ObjectId(identifier) }
      : { email: identifier };

    const user = await this.userModel.findOne(query);
    if (!user) throw new NotFoundException('User not found');

    if (user.role === Role.JOBSEEKER) {
      const jobSeeker = await this.jobSeekerModel.findOne({
        userId: user._id,
      });
      return { user, jobSeeker };
    } else if (user.role === Role.COMPANY) {
      return { user };
    }

    return { user };
  }

  async getProfile(userId: string) {
    const user = await this.userModel.findById(new Types.ObjectId(userId));
    if (!user) throw new NotFoundException('User not found');

    if (user.role === Role.JOBSEEKER) {
      const jobSeeker = await this.jobSeekerModel.findOne({
        userId: user._id,
      });
      return { user, jobSeeker };
    } else if (user.role === Role.COMPANY) {
      return { user };
    }

    return { user };
  }

  async updateProfile(
    userId: string,
    updateData: UpdateProfileDto,
    file?: Express.Multer.File,
  ) {
    // Fetch user first
    const user = await this.userModel.findById(new Types.ObjectId(userId));
    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Fields mapping
    const userFields = ['name'];
    const jobSeekerFields = [
      'phoneNumber',
      'location',
      'experienceLevel',
      'preferredRoles',
      'preferredIndustries',
      'preferredLocations',
      'minimumSalaryExpected',
    ];

    const userUpdate: Record<string, any> = {};
    const jobSeekerUpdate: Record<string, any> = {};

    for (const key of Object.keys(updateData)) {
      if (userFields.includes(key)) userUpdate[key] = updateData[key];
      if (jobSeekerFields.includes(key)) jobSeekerUpdate[key] = updateData[key];
    }

    // Update user
    let updatedUser;
    if (Object.keys(userUpdate).length > 0) {
      updatedUser = await this.userModel.findByIdAndUpdate(
        new Types.ObjectId(userId),
        { $set: userUpdate },
        { new: true },
      );
      if (!updatedUser) {
        // This should never happen since we fetched user above
        throw new NotFoundException('User not found after update');
      }
    } else {
      updatedUser = user; // Safe fallback
    }

    // Update jobSeeker
    let updatedJobSeeker = null;
    if (
      user.role === Role.JOBSEEKER &&
      Object.keys(jobSeekerUpdate).length > 0
    ) {
      updatedJobSeeker = await this.jobSeekerModel.findOneAndUpdate(
        { userId: new Types.ObjectId(userId) },
        { $set: jobSeekerUpdate },
        { new: true, upsert: true },
      );
    }
    await this.activityService.logActivity(userId, {
      action: ActivityType.PROFILE_UPDATED,
    });

    return {
      user: updatedUser,
      jobSeeker: updatedJobSeeker,
    };
  }

  async deleteUser(userId: string) {
    const user = await this.userModel.findById(new Types.ObjectId(userId));
    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (user.role === Role.JOBSEEKER) {
      await this.jobSeekerModel.deleteOne({ userId: user._id });
      await this.resumeModel.deleteMany({ userId: user._id });
    }

    if (user.role === Role.COMPANY) {
      await this.companyService.deleteCompany(user._id);
    }
    await this.userModel.findByIdAndDelete(new Types.ObjectId(userId));

    return { message: 'User deleted successfully' };
  }

  async saveJob(userId: string, jobId: string) {
    if (!isValidObjectId(jobId)) {
      throw new NotFoundException('Invalid job id');
    }

    const user = await this.userModel.findById(new Types.ObjectId(userId));
    if (!user) throw new NotFoundException('User not found');

    if (user.role !== Role.JOBSEEKER) {
      throw new NotFoundException('Only job seekers can save jobs');
    }

    const jobSeeker = await this.jobSeekerModel.findOneAndUpdate(
      { userId: new Types.ObjectId(userId) },
      { $addToSet: { savedJobs: new Types.ObjectId(jobId) } },
      { new: true },
    );
    await this.activityService.logActivity(userId, {
      action: ActivityType.JOB_SAVED,
      jobId,
    });

    return jobSeeker;
  }

  async unsaveJob(userId: string, jobId: string) {
    if (!isValidObjectId(jobId)) {
      throw new NotFoundException('Invalid job id');
    }

    const user = await this.userModel.findById(new Types.ObjectId(userId));
    if (!user) throw new NotFoundException('User not found');

    if (user.role !== Role.JOBSEEKER) {
      throw new NotFoundException('Only job seekers can unsave jobs');
    }

    const jobSeeker = await this.jobSeekerModel.findOneAndUpdate(
      { userId: new Types.ObjectId(userId) },
      { $pull: { savedJobs: new Types.ObjectId(jobId) } },
      { new: true },
    );
    await this.activityService.logActivity(userId, {
      action: ActivityType.JOB_UNSAVED,
      jobId,
    });

    return jobSeeker;
  }

  async getSavedJobs(userId: string) {
    const user = await this.userModel.findById(new Types.ObjectId(userId));
    if (!user) throw new NotFoundException('User not found');

    if (user.role !== Role.JOBSEEKER) {
      throw new NotFoundException('Only job seekers can view saved jobs');
    }

    const jobSeeker = await this.jobSeekerModel
      .findOne({ userId: new Types.ObjectId(userId) })
      .populate('savedJobs'); // populate Job details

    return jobSeeker?.savedJobs || [];
  }
}
