import {
  Controller,
  Get,
  Post,
  Body,
  Put,
  Param,
  Delete,
  Query,
  HttpStatus,
  UseGuards,
  Req,
} from '@nestjs/common';
import { JobService } from './job.service';
import { CreateJobDto } from './dto/create.job.dto';
import { UpdateJobDto } from './dto/update.job.dto';
import { Job } from './schemas/job.schema';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiQuery,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt/jwt.auth.gaurd';
import { UpdateJobStatusDto } from './dto/update.job.status.dto';
import { IResponse } from '../../utils/IResponse';

@ApiTags('jobs')
@UseGuards(JwtAuthGuard)
@Controller('job')
export class JobController {
  constructor(private readonly jobService: JobService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new job listing' })
  @ApiResponse({ status: 201, type: Job })
  async create(
    @Req() req,
    @Body() createJobDto: CreateJobDto,
  ): Promise<IResponse<Job>> {
    const userId = req.user.sub;

    const job = await this.jobService.create(createJobDto, userId);

    return {
      statusCode: HttpStatus.CREATED,
      message: 'Job listing created successfully',
      payload: job,
    };
  }
  @Get('company/:companyId')
  async getJobsCompany(@Req() req) {
    const companyId = req.user.sub;
    return this.jobService.getJobsByCompany(companyId);
  }

  @Get()
  @ApiOperation({ summary: 'Retrieve all job listings with filters' })
  @ApiQuery({ name: 'location', required: false })
  @ApiQuery({ name: 'experienceLevel', required: false })
  @ApiQuery({ name: 'jobType', required: false })
  @ApiQuery({ name: 'isActive', required: false, type: Boolean })
  async findAll(
    @Query('location') location?: string,
    @Query('experienceLevel') experienceLevel?: string,
    @Query('jobType') jobType?: string,
    @Query('isActive') isActive?: string,
  ): Promise<IResponse<Job[]>> {
    console.log('inside');
    const jobs = await this.jobService.findAll(
      location,
      experienceLevel,
      jobType,
      isActive !== undefined ? isActive === 'true' : undefined,
    );

    return {
      statusCode: HttpStatus.OK,
      message: 'Job listings retrieved successfully',
      payload: jobs,
    };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Retrieve job by ID' })
  @ApiParam({ name: 'id', description: 'Job ID' })
  async findOne(@Req() req, @Param('id') id: string): Promise<IResponse<Job>> {
    const userId = req.user.sub;
    const job = await this.jobService.findOne(id, userId);

    return {
      statusCode: HttpStatus.OK,
      message: 'Job listing retrieved successfully',
      payload: job,
    };
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update a job listing' })
  async update(
    @Req() req,
    @Param('id') id: string,
    @Body() updateJobDto: UpdateJobDto,
  ): Promise<IResponse<Job>> {
    const userId = req.user.sub;

    const job = await this.jobService.update(id, userId, updateJobDto);

    return {
      statusCode: HttpStatus.OK,
      message: 'Job listing updated successfully',
      payload: job,
    };
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a job listing' })
  async remove(@Req() req, @Param('id') id: string): Promise<IResponse<void>> {
    const userId = req.user.sub;

    await this.jobService.remove(id, userId);

    return {
      statusCode: HttpStatus.OK,
      message: 'Job listing deleted successfully',
    };
  }

  @Put(':id/status')
  async updateJobStatus(
    @Param('id') id: string,
    @Body() updateJobStatusDto: UpdateJobStatusDto,
  ): Promise<IResponse<Job>> {
    const result = await this.jobService.updateJobStatus(
      id,
      updateJobStatusDto,
    );
    return {
      statusCode: HttpStatus.OK,
      message: 'Job status updated successfully',
      payload: result.data,
    };
  }

  @Get('match/:jobseekerId')
  @ApiOperation({ summary: 'Get matched jobs for a job seeker (paginated)' })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'limit', required: false })
  async getMatchedJobs(
    @Req() req,
    @Query('page') page = '1',
    @Query('limit') limit = '10',
  ): Promise<IResponse<Job>> {
    const jobseekerId = req.user.sub;
    const matchedJobs = await this.jobService.matchJobsForSeeker(
      jobseekerId,
      parseInt(page),
      parseInt(limit),
    );

    return {
      statusCode: HttpStatus.OK,
      message: 'Matched jobs retrieved successfully',
      payload: matchedJobs,
    };
  }

  @Get('match/:jobseekerId/:jobId')
  @ApiOperation({
    summary: 'Get match score for a specific job for a job seeker',
  })
  async getMatchedJob(
    @Req() req,
    @Param('jobId') jobId: string,
  ): Promise<IResponse<Job>> {
    const jobseekerId = req.user.sub;
    const matchedJob = await this.jobService.matchSpecificJob(
      jobseekerId,
      jobId,
    );

    return {
      statusCode: HttpStatus.OK,
      message: 'Matched job retrieved successfully',
      payload: matchedJob,
    };
  }

  @Post('/apply/:jobId')
  async applyForJob(@Param('jobId') jobId: string, @Req() req) {
    const userId = req.user.sub;

    const result = await this.jobService.applyForJob(jobId, userId);
    return {
      statusCode: HttpStatus.OK,
      message: 'Applied successfully',
      payload: result,
    };
  }

  @Get(':jobId/applicants')
  async getApplicants(@Param('jobId') jobId: string, @Req() req) {
    const result = await this.jobService.getJobApplicants(jobId);
    return {
      statusCode: HttpStatus.OK,
      message: 'Applied successfully',
      payload: result,
    };
  }
}
