import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Job, JobDocument } from './schemas/job.schema';
import { Company, CompanyDocument } from '../company/schemas/company.schema';
import { CreateJobDto } from './dto/create.job.dto';
import { UpdateJobDto } from './dto/update.job.dto';
import { UpdateJobStatusDto } from './dto/update.job.status.dto';
import {
  JobSeeker,
  JobSeekerDocument,
} from '../user/schemas/jobseeker.schema ';
import { Resume, ResumeDocument } from '../resume/schema/resume.schema';
import { User } from '../user/schemas/user.schema';
import { ActivityService } from '../activity/activity.service';
import { ActivityType } from '../activity/schema/activity.schema';

@Injectable()
export class JobService {
  constructor(
    @InjectModel(Job.name) private jobModel: Model<JobDocument>,
    @InjectModel(Company.name) private companyModel: Model<CompanyDocument>,
    @InjectModel(JobSeeker.name)
    private jobSeekerModel: Model<JobSeekerDocument>,
    @InjectModel(Resume.name) private resumeModel: Model<ResumeDocument>,
    @InjectModel(User.name) private userModel: Model<User>,
    private activityService: ActivityService,
  ) {}

  async create(createJobDto: CreateJobDto, userId: string): Promise<Job> {
    console.log('userId', userId);
    const company = await this.companyModel.findOne({
      userId: new Types.ObjectId(userId),
    });
    console.log('data', createJobDto);

    if (!company) {
      throw new NotFoundException('Company not found for this user');
    }

    const job = new this.jobModel({
      ...createJobDto,
      companyId: company._id,
    });

    return job.save();
  }

  async getJobsByCompany(userId: string) {
    console.log('userId', userId);
    if (!Types.ObjectId.isValid(userId)) {
      throw new NotFoundException('Invalid user ID');
    }

    const company = await this.companyModel
      .findOne({ userId: new Types.ObjectId(userId) })
      .lean();
    console.log('company', company);
    if (!company) {
      throw new NotFoundException('No company found for this user');
    }
    const jobs = await this.jobModel.find({ companyId: company._id }).lean();

    if (!jobs || jobs.length === 0) {
      throw new NotFoundException('No jobs found for this company');
    }

    return {
      company: {
        id: company._id,
        name: company.companyName,
        industry: company.industry,
        website: company.websiteUrl,
      },
      jobs,
    };
  }

  async findAll(
    location?: string,
    experienceLevel?: string,
    jobType?: string,
    isActive?: boolean,
  ): Promise<Job[]> {
    const query: any = {};

    if (location) {
      query.location = { $regex: location, $options: 'i' };
    }

    if (experienceLevel) {
      query.experienceLevel = experienceLevel;
    }

    if (jobType) {
      query.jobType = jobType;
    }

    if (isActive !== undefined) {
      query.isActive = isActive;
    }
    console.log('query', query);
    return this.jobModel
      .find(query)
      .populate('companyId')
      .sort({ createdAt: -1 })
      .exec();
  }

  async findOne(jobId: string, userId: string): Promise<Job> {
    const job = await this.jobModel
      .findById(jobId)
      .populate('companyId')
      .exec();

    if (!job) {
      throw new NotFoundException('Job not found');
    }
    await this.activityService.logActivity(userId, {
      action: ActivityType.VIEWED_JOB,
      jobId,
    });

    return job;
  }

  async update(
    jobId: string,
    userId: string,
    updateJobDto: UpdateJobDto,
  ): Promise<Job> {
    console.log('user id', userId);
    const company = await this.companyModel.findOne({
      userId: new Types.ObjectId(userId),
    });

    console.log('data', updateJobDto);
    if (!company) {
      throw new NotFoundException('Company not found');
    }

    const job = await this.jobModel.findOneAndUpdate(
      { _id: jobId, companyId: new Types.ObjectId(company._id) },
      updateJobDto,
      { new: true },
    );
    if (!job) {
      throw new NotFoundException('Job not found or not authorized');
    }

    return job;
  }

  async remove(jobId: string, userId: string): Promise<void> {
    const company = await this.companyModel.findOne({
      userId: new Types.ObjectId(userId),
    });
    if (!company) {
      throw new NotFoundException('Company not found');
    }

    const job = await this.jobModel.findOneAndDelete({
      _id: jobId,
      companyId: company._id,
    });

    if (!job) {
      throw new NotFoundException(
        'Job not found or you are not authorized to delete it',
      );
    }

    await this.jobSeekerModel.updateMany(
      { savedJobs: new Types.ObjectId(jobId) },
      { $pull: { savedJobs: new Types.ObjectId(jobId) } },
    );
    console.log(`Job ${jobId} deleted and removed from all savedJobs`);
  }

  async updateJobStatus(jobId: string, updateJobStatusDto: UpdateJobStatusDto) {
    const job = await this.jobModel.findById(jobId);

    if (!job) {
      throw new NotFoundException('Job not found');
    }

    job.isActive = updateJobStatusDto.isActive;

    await job.save();

    return {
      data: job,
    };
  }
  async matchJobsForSeeker(jobseekerUserId: string, page = 1, limit = 10) {
    try {
      // Validate inputs
      if (!jobseekerUserId) {
        throw new Error('Job seeker user ID is required');
      }

      if (isNaN(page) || page < 1) {
        page = 1;
      }

      if (isNaN(limit) || limit < 1 || limit > 50) {
        limit = 10;
      }

      const skip = (page - 1) * limit;

      // Check if job seeker exists
      const jobSeeker = await this.jobSeekerModel.findOne({
        userId: new Types.ObjectId(jobseekerUserId),
      });
      if (!jobSeeker) {
        throw new NotFoundException('Job seeker not found');
      }

      const results = await this.jobSeekerModel.aggregate([
        // Match the jobseeker by userId
        { $match: { userId: new Types.ObjectId(jobseekerUserId) } },

        // Lookup only the primary resume for skills using userId
        {
          $lookup: {
            from: 'resumes',
            localField: 'userId',
            foreignField: 'userId',
            as: 'resume',
            pipeline: [
              { $match: { isPrimary: true } }, // Only get the primary resume
            ],
          },
        },
        { $unwind: { path: '$resume', preserveNullAndEmptyArrays: true } },

        // Lookup all active jobs
        {
          $lookup: {
            from: 'jobs',
            let: {
              seekerExp: '$experienceLevel',
              seekerLoc: '$location',
              seekerMinSalary: '$minimumSalaryExpected',
              seekerRoles: { $ifNull: ['$preferredRoles', []] },
              seekerSkills: { $ifNull: ['$resume.parsedData.skills', []] },
              seekerPreferredLocs: { $ifNull: ['$preferredLocations', []] },
              seekerPreferredIndustries: {
                $ifNull: ['$preferredIndustries', []],
              },
            },
            pipeline: [
              { $match: { isActive: true } }, // Only match active jobs
              {
                $addFields: {
                  expMatch: {
                    $cond: [
                      {
                        $eq: [
                          { $toLower: '$experienceLevel' },
                          { $toLower: '$$seekerExp' },
                        ],
                      },
                      1,
                      0,
                    ],
                  },
                  locMatch: {
                    $cond: [
                      {
                        $eq: [
                          { $toLower: '$location' },
                          { $toLower: '$$seekerLoc' },
                        ],
                      },
                      1,
                      0,
                    ],
                  },
                  preferredLocMatch: {
                    $cond: [
                      {
                        $in: [
                          { $toLower: '$location' },
                          {
                            $map: {
                              input: '$$seekerPreferredLocs',
                              as: 'loc',
                              in: { $toLower: '$$loc' },
                            },
                          },
                        ],
                      },
                      1,
                      0,
                    ],
                  },
                  salaryMatch: {
                    $cond: [
                      { $gte: ['$maxSalary', '$$seekerMinSalary'] },
                      1,
                      0,
                    ],
                  },

                  // Skills match safely with case-insensitive comparison
                  skillsMatch: {
                    $let: {
                      vars: {
                        jobSkills: { $ifNull: ['$skills', []] },
                        seekerSkills: '$$seekerSkills',
                      },
                      in: {
                        $cond: [
                          {
                            $and: [
                              { $gt: [{ $size: '$$jobSkills' }, 0] },
                              { $isArray: '$$seekerSkills' },
                            ],
                          },
                          {
                            $divide: [
                              {
                                $size: {
                                  $setIntersection: [
                                    {
                                      $map: {
                                        input: '$$jobSkills',
                                        as: 'skill',
                                        in: { $toLower: '$$skill' },
                                      },
                                    },
                                    {
                                      $map: {
                                        input: '$$seekerSkills',
                                        as: 'skill',
                                        in: { $toLower: '$$skill' },
                                      },
                                    },
                                  ],
                                },
                              },
                              { $size: '$$jobSkills' },
                            ],
                          },
                          0,
                        ],
                      },
                    },
                  },

                  // Role match - jobType is a single string, so we check if it's in seeker's preferred roles with case-insensitive comparison
                  roleMatch: {
                    $cond: [
                      {
                        $and: [
                          { $ne: ['$jobType', null] },
                          { $ne: ['$$seekerRoles', null] },
                          {
                            $in: [
                              { $toLower: '$jobType' },
                              {
                                $map: {
                                  input: '$$seekerRoles',
                                  as: 'role',
                                  in: { $toLower: '$$role' },
                                },
                              },
                            ],
                          },
                        ],
                      },
                      1,
                      0,
                    ],
                  },

                  // Qualifications match - check if seeker meets job qualifications with case-insensitive comparison
                  qualificationMatch: {
                    $let: {
                      vars: {
                        jobQualifications: { $ifNull: ['$qualifications', []] },
                        seekerQualifications: {
                          $ifNull: ['$resume.parsedData.qualifications', []],
                        },
                      },
                      in: {
                        $cond: [
                          { $gt: [{ $size: '$$jobQualifications' }, 0] },
                          {
                            $divide: [
                              {
                                $size: {
                                  $setIntersection: [
                                    {
                                      $map: {
                                        input: '$$jobQualifications',
                                        as: 'qual',
                                        in: { $toLower: '$$qual' },
                                      },
                                    },
                                    {
                                      $map: {
                                        input: '$$seekerQualifications',
                                        as: 'qual',
                                        in: { $toLower: '$$qual' },
                                      },
                                    },
                                  ],
                                },
                              },
                              { $size: '$$jobQualifications' },
                            ],
                          },
                          0,
                        ],
                      },
                    },
                  },

                  // Industry match safely (assuming job has an industry field) with case-insensitive comparison
                  industryMatch: {
                    $cond: [
                      {
                        $in: [
                          { $toLower: '$industry' },
                          {
                            $map: {
                              input: '$$seekerPreferredIndustries',
                              as: 'ind',
                              in: { $toLower: '$$ind' },
                            },
                          },
                        ],
                      },
                      1,
                      0,
                    ],
                  },
                },
              },

              // Weighted match score converted to percentage (max score is 16, so multiply by 100/16 = 6.25) and rounded to 2 decimal places
              {
                $addFields: {
                  matchScore: {
                    $round: [
                      {
                        $multiply: [
                          {
                            $add: [
                              { $multiply: ['$skillsMatch', 4] }, // Skills carry highest weight
                              { $multiply: ['$qualificationMatch', 3] }, // Qualifications match
                              { $multiply: ['$expMatch', 2] }, // Experience match
                              { $multiply: ['$locMatch', 2] }, // Location match
                              { $multiply: ['$preferredLocMatch', 1] }, // Preferred location match
                              { $multiply: ['$salaryMatch', 2] }, // Salary match
                              { $multiply: ['$roleMatch', 1] }, // Role match
                              { $multiply: ['$industryMatch', 1] }, // Industry match
                            ],
                          },
                          6.25, // Convert to percentage (100/16)
                        ],
                      },
                      2, // Round to 2 decimal places
                    ],
                  },
                },
              },

              { $sort: { matchScore: -1 } },
              { $skip: skip },
              { $limit: limit },
            ],
            as: 'matchedJobs',
          },
        },

        // { $project: { _id: 0, userId: 1, name: 1, matchedJobs: 1 } },
      ]);
      console.log('results', results);
      const payload = results[0] || {
        userId: jobseekerUserId,
        matchedJobs: [],
      };

      return payload; // jobseeker info + matched jobs
    } catch (error) {
      console.error('Error in matchJobsForSeeker:', error);
      throw error;
    }
  }

  async matchSpecificJob(jobseekerUserId: string, jobId: string) {
    try {
      // Validate inputs
      if (!jobseekerUserId) {
        throw new Error('Job seeker user ID is required');
      }

      if (!jobId) {
        throw new Error('Job ID is required');
      }

      // Check if job seeker exists
      const jobSeeker = await this.jobSeekerModel.findOne({
        userId: new Types.ObjectId(jobseekerUserId),
      });
      if (!jobSeeker) {
        throw new NotFoundException('Job seeker not found');
      }

      // Check if job exists
      const job = await this.jobModel.findById(jobId);
      if (!job) {
        throw new NotFoundException('Job not found');
      }
      console.log('jobSeeker', jobSeeker);

      const results = await this.jobSeekerModel.aggregate([
        { $match: { userId: new Types.ObjectId(jobseekerUserId) } },

        {
          $lookup: {
            from: 'resumes',
            localField: 'userId',
            foreignField: 'userId',
            as: 'resume',
            pipeline: [
              { $match: { isPrimary: true } }, // Only get the primary resume
            ],
          },
        },
        { $unwind: { path: '$resume', preserveNullAndEmptyArrays: true } },

        {
          $lookup: {
            from: 'jobs',
            let: {
              seekerUserId: '$userId', // Add seekerUserId to check applicants
              seekerExp: '$experienceLevel',
              seekerLoc: '$location',
              seekerMinSalary: '$minimumSalaryExpected',
              seekerRoles: { $ifNull: ['$preferredRoles', []] },
              seekerSkills: { $ifNull: ['$resume.parsedData.skills', []] },
              seekerPreferredLocs: { $ifNull: ['$preferredLocations', []] },
              seekerPreferredIndustries: {
                $ifNull: ['$preferredIndustries', []],
              },
            },
            pipeline: [
              { $match: { _id: new Types.ObjectId(jobId), isActive: true } }, // Only active job

              // Calculate match fields
              {
                $addFields: {
                  // Check if user has already applied to this job
                  hasApplied: {
                    $in: [
                      '$$seekerUserId',
                      {
                        $ifNull: [
                          {
                            $map: {
                              input: '$applicants',
                              as: 'app',
                              in: '$$app.userId',
                            },
                          },
                          [],
                        ],
                      },
                    ],
                  },
                  expMatch: {
                    $cond: [
                      {
                        $eq: [
                          { $toLower: '$experienceLevel' },
                          { $toLower: '$$seekerExp' },
                        ],
                      },
                      1,
                      0,
                    ],
                  },
                  locMatch: {
                    $cond: [
                      {
                        $eq: [
                          { $toLower: '$location' },
                          { $toLower: '$$seekerLoc' },
                        ],
                      },
                      1,
                      0,
                    ],
                  },
                  preferredLocMatch: {
                    $cond: [
                      {
                        $in: [
                          { $toLower: '$location' },
                          {
                            $map: {
                              input: '$$seekerPreferredLocs',
                              as: 'loc',
                              in: { $toLower: '$$loc' },
                            },
                          },
                        ],
                      },
                      1,
                      0,
                    ],
                  },
                  salaryMatch: {
                    $cond: [
                      { $gte: ['$maxSalary', '$$seekerMinSalary'] },
                      1,
                      0,
                    ],
                  },

                  // Skills match safely with case-insensitive comparison
                  skillsMatch: {
                    $let: {
                      vars: {
                        jobSkills: { $ifNull: ['$skills', []] },
                        seekerSkills: '$$seekerSkills',
                      },
                      in: {
                        $cond: [
                          {
                            $and: [
                              { $gt: [{ $size: '$$jobSkills' }, 0] },
                              { $isArray: '$$seekerSkills' },
                            ],
                          },
                          {
                            $divide: [
                              {
                                $size: {
                                  $setIntersection: [
                                    {
                                      $map: {
                                        input: '$$jobSkills',
                                        as: 'skill',
                                        in: { $toLower: '$$skill' },
                                      },
                                    },
                                    {
                                      $map: {
                                        input: '$$seekerSkills',
                                        as: 'skill',
                                        in: { $toLower: '$$skill' },
                                      },
                                    },
                                  ],
                                },
                              },
                              { $size: '$$jobSkills' },
                            ],
                          },
                          0,
                        ],
                      },
                    },
                  },

                  // Role match - jobType is a single string, so we check if it's in seeker's preferred roles with case-insensitive comparison
                  roleMatch: {
                    $cond: [
                      {
                        $and: [
                          { $ne: ['$jobType', null] },
                          { $ne: ['$$seekerRoles', null] },
                          {
                            $in: [
                              { $toLower: '$jobType' },
                              {
                                $map: {
                                  input: '$$seekerRoles',
                                  as: 'role',
                                  in: { $toLower: '$$role' },
                                },
                              },
                            ],
                          },
                        ],
                      },
                      1,
                      0,
                    ],
                  },

                  // Qualifications match - check if seeker meets job qualifications with case-insensitive comparison
                  qualificationMatch: {
                    $let: {
                      vars: {
                        jobQualifications: { $ifNull: ['$qualifications', []] },
                        seekerQualifications: {
                          $ifNull: ['$resume.parsedData.qualifications', []],
                        },
                      },
                      in: {
                        $cond: [
                          { $gt: [{ $size: '$$jobQualifications' }, 0] },
                          {
                            $divide: [
                              {
                                $size: {
                                  $setIntersection: [
                                    {
                                      $map: {
                                        input: '$$jobQualifications',
                                        as: 'qual',
                                        in: { $toLower: '$$qual' },
                                      },
                                    },
                                    {
                                      $map: {
                                        input: '$$seekerQualifications',
                                        as: 'qual',
                                        in: { $toLower: '$$qual' },
                                      },
                                    },
                                  ],
                                },
                              },
                              { $size: '$$jobQualifications' },
                            ],
                          },
                          0,
                        ],
                      },
                    },
                  },

                  // Industry match safely (assuming job has an industry field) with case-insensitive comparison
                  industryMatch: {
                    $cond: [
                      {
                        $in: [
                          { $toLower: '$industry' },
                          {
                            $map: {
                              input: '$$seekerPreferredIndustries',
                              as: 'ind',
                              in: { $toLower: '$$ind' },
                            },
                          },
                        ],
                      },
                      1,
                      0,
                    ],
                  },
                },
              },

              // Weighted match score converted to percentage (max score is 16, so multiply by 100/16 = 6.25) and rounded to 2 decimal places
              {
                $addFields: {
                  matchScore: {
                    $round: [
                      {
                        $multiply: [
                          {
                            $add: [
                              { $multiply: ['$skillsMatch', 4] }, // Skills carry highest weight
                              { $multiply: ['$qualificationMatch', 3] }, // Qualifications match
                              { $multiply: ['$expMatch', 2] }, // Experience match
                              { $multiply: ['$locMatch', 2] }, // Location match
                              { $multiply: ['$preferredLocMatch', 1] }, // Preferred location match
                              { $multiply: ['$salaryMatch', 2] }, // Salary match
                              { $multiply: ['$roleMatch', 1] }, // Role match
                              { $multiply: ['$industryMatch', 1] }, // Industry match
                            ],
                          },
                          6.25, // Convert to percentage (100/16)
                        ],
                      },
                      2, // Round to 2 decimal places
                    ],
                  },
                },
              },
            ],
            as: 'matchedJob',
          },
        },
      ]);

      console.log('results', results);
      return results[0] || { userId: jobseekerUserId, matchedJob: [] };
    } catch (error) {
      console.error('Error in matchSpecificJob:', error);
      throw error;
    }
  }

  async applyForJob(jobId: string, userId: string) {
    const userObjectId = new Types.ObjectId(userId);
    const jobObjectId = new Types.ObjectId(jobId);

    const resume = await this.resumeModel.findOne({
      userId: userObjectId,
      isPrimary: true,
    });

    if (!resume) {
      throw new BadRequestException('Primary resume not found');
    }
    console.log('resume');

    const result = await this.jobModel.updateOne(
      {
        _id: jobObjectId,
        'applicants.userId': { $ne: userObjectId },
      },
      {
        $push: {
          applicants: {
            userId: userObjectId,
            resumeId: resume._id,
            resumeScore: resume.analysisResults?.ats_compatibility_score ?? 0,
            appliedAt: new Date(),
          },
        },
      },
    );
    console.log('result', result);

    if (!result) {
      const jobExists = await this.jobModel.exists({ _id: jobObjectId });
      if (!jobExists) {
        throw new NotFoundException('Job not found.');
      } else {
        throw new BadRequestException('You have already applied to this job.');
      }
    }

    if (result.matchedCount === 0) {
      throw new BadRequestException('Already applied or job not found');
    }
    await this.activityService.logActivity(userId, {
      action: ActivityType.APPLIED_JOB,
      jobId,
      metadata: {
        resumeId: resume._id,
        resumeScore: resume.analysisResults?.ats_compatibility_score ?? 0,
      },
    });

    return result;
  }

  async getJobApplicants(jobId: string) {
    const jobObjectId = new Types.ObjectId(jobId);

    const results = await this.jobModel.aggregate([
      { $match: { _id: jobObjectId } },

      // Unwind applicants
      { $unwind: { path: '$applicants', preserveNullAndEmptyArrays: true } },

      // Lookup user info
      {
        $lookup: {
          from: 'users',
          localField: 'applicants.userId',
          foreignField: '_id',
          as: 'user',
        },
      },
      { $unwind: '$user' },

      // Lookup jobseeker profile
      {
        $lookup: {
          from: 'job_seekers',
          localField: 'applicants.userId',
          foreignField: 'userId',
          as: 'jobSeekerProfile',
        },
      },
      {
        $unwind: {
          path: '$jobSeekerProfile',
          preserveNullAndEmptyArrays: true,
        },
      },

      // Lookup primary resume
      {
        $lookup: {
          from: 'resumes',
          let: { uid: '$applicants.userId' },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ['$userId', '$$uid'] },
                    { $eq: ['$isPrimary', true] },
                  ],
                },
              },
            },
          ],
          as: 'resume',
        },
      },
      { $unwind: { path: '$resume', preserveNullAndEmptyArrays: true } },

      // Compute dynamic job match score
      {
        $addFields: {
          matchScore: {
            $let: {
              vars: {
                jobSkills: { $ifNull: ['$skills', []] },
                seekerSkills: { $ifNull: ['$resume.parsedData.skills', []] },
                jobQuals: { $ifNull: ['$qualifications', []] },
                seekerQuals: {
                  $ifNull: ['$resume.parsedData.qualifications', []],
                },
              },
              in: {
                $round: [
                  {
                    $multiply: [
                      {
                        $add: [
                          // Skills match (weight 4)
                          {
                            $cond: [
                              { $gt: [{ $size: '$$jobSkills' }, 0] },
                              {
                                $multiply: [
                                  {
                                    $divide: [
                                      {
                                        $size: {
                                          $setIntersection: [
                                            '$$jobSkills',
                                            '$$seekerSkills',
                                          ],
                                        },
                                      },
                                      { $size: '$$jobSkills' },
                                    ],
                                  },
                                  4,
                                ],
                              },
                              0,
                            ],
                          },
                          // Qualifications match (weight 3)
                          {
                            $cond: [
                              { $gt: [{ $size: '$$jobQuals' }, 0] },
                              {
                                $multiply: [
                                  {
                                    $divide: [
                                      {
                                        $size: {
                                          $setIntersection: [
                                            '$$jobQuals',
                                            '$$seekerQuals',
                                          ],
                                        },
                                      },
                                      { $size: '$$jobQuals' },
                                    ],
                                  },
                                  3,
                                ],
                              },
                              0,
                            ],
                          },
                          // Experience match (weight 2)
                          {
                            $cond: [
                              {
                                $eq: [
                                  { $toLower: '$experienceLevel' },
                                  {
                                    $toLower:
                                      '$jobSeekerProfile.experienceLevel',
                                  },
                                ],
                              },
                              2,
                              0,
                            ],
                          },
                          // Location match (weight 2)
                          {
                            $cond: [
                              {
                                $eq: [
                                  { $toLower: '$location' },
                                  { $toLower: '$jobSeekerProfile.location' },
                                ],
                              },
                              2,
                              0,
                            ],
                          },
                          // Preferred location (weight 1)
                          {
                            $cond: [
                              {
                                $in: [
                                  { $toLower: '$location' },
                                  '$jobSeekerProfile.preferredLocations',
                                ],
                              },
                              1,
                              0,
                            ],
                          },
                          // Salary match (weight 2)
                          {
                            $cond: [
                              {
                                $gte: [
                                  '$maxSalary',
                                  '$jobSeekerProfile.minimumSalaryExpected',
                                ],
                              },
                              2,
                              0,
                            ],
                          },
                          // Role match (weight 1)
                          {
                            $cond: [
                              {
                                $in: [
                                  { $toLower: '$jobType' },
                                  '$jobSeekerProfile.preferredRoles',
                                ],
                              },
                              1,
                              0,
                            ],
                          },
                          // Industry match (weight 1)
                          {
                            $cond: [
                              {
                                $in: [
                                  { $toLower: '$industry' },
                                  '$jobSeekerProfile.preferredIndustries',
                                ],
                              },
                              1,
                              0,
                            ],
                          },
                        ],
                      },
                      6.25,
                    ],
                  },
                  2,
                ],
              },
            },
          },
        },
      },

      // Project final output including skills and strengths
      {
        $project: {
          _id: 0,
          user: { id: '$user._id', name: '$user.name', email: '$user.email' },
          jobSeekerProfile: 1,
          resume: {
            fileName: '$resume.fileName',
            fileUrl: '$resume.fileUrl',
            atsScore: '$applicants.resumeScore',
            skills: '$resume.parsedData.skills',
            strengths: '$resume.analysisResults.analysis.strengths',
          },
          appliedAt: '$applicants.appliedAt',
          matchScore: 1,
        },
      },
    ]);

    return results;
  }
}
