import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, isValidObjectId, Types } from 'mongoose';
import { User, UserDocument } from './schemas/user.schema';
import { JobSeeker, JobSeekerDocument } from './schemas/jobseeker.schema ';
import { UserDto } from './dto/user.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { Role } from '../auth/roles/role.enum';
import { CompanyService } from '../company/company.service';
import { Resume,ResumeDocument } from '../resume/resume.schema';

@Injectable()
export class UserService {
  constructor(
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    @InjectModel(JobSeeker.name) private jobSeekerModel: Model<JobSeekerDocument>,
     @InjectModel(Resume.name) private resumeModel: Model<ResumeDocument>,
    private companyService: CompanyService,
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

  async findUser(identifier: string) {
    const query = isValidObjectId(identifier)
      ? { _id: identifier }
      : { email: identifier };

    const user = await this.userModel.findOne(query);
    if (!user) throw new NotFoundException('User not found');

    if (user.role === Role.JOBSEEKER) {
      const jobSeeker = await this.jobSeekerModel.findOne({
        userId: user._id,
      });
      return { user, jobSeeker };
    }
      else if(user.role===Role.COMPANY){
      return { user }
    }

    return { user };
  }

  async getProfile(userId: string) {
    const user = await this.userModel.findById(userId);
    if (!user) throw new NotFoundException('User not found');

    if (user.role === Role.JOBSEEKER) {
      const jobSeeker = await this.jobSeekerModel.findOne({
        userId: user._id,
      });
      return { user, jobSeeker };
    }
    else if(user.role===Role.COMPANY){
      return { user }
    }

    return { user };
  }

async updateProfile(
  userId: string,
  updateData: UpdateProfileDto,
  file?: Express.Multer.File,
) {
  // Fetch user first
  const user = await this.userModel.findById(userId);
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
      userId,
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
  if (user.role === Role.JOBSEEKER && Object.keys(jobSeekerUpdate).length > 0) {
    updatedJobSeeker = await this.jobSeekerModel.findOneAndUpdate(
      { userId },
      { $set: jobSeekerUpdate },
      { new: true, upsert: true },
    );
  }

  return {
    user: updatedUser,
    jobSeeker: updatedJobSeeker,
  };
}


 async deleteUser(userId: string) {
  const user = await this.userModel.findById(userId);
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
  await this.userModel.findByIdAndDelete(userId);

  return { message: 'User deleted successfully' };
}

}
