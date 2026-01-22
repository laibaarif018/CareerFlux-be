import {
  Controller,
  Body,
  Post,
  Put,
  Req,
  UseGuards,
  HttpStatus,
  Delete,
  Get,
  Param,
  UseInterceptors,
  UploadedFile,
} from '@nestjs/common';
import { ApiResponse } from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { UserService } from './user.service';
import { User } from './schemas/user.schema';
import { JobSeeker } from './schemas/jobseeker.schema ';
import { UserDto } from './dto/user.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { JwtAuthGuard } from '../auth/jwt/jwt.auth.gaurd';
import { pdfMulterConfig } from '../../config/multer';
import { IResponse } from 'src/utils/IResponse';

interface UserProfile {
  user: User;
  jobSeeker?: JobSeeker | null;
}

@Controller('user')
export class UserController {
  constructor(private readonly userService: UserService) {}

  // CREATE USER
  @Post()
  @ApiResponse({ status: 201, description: 'User created successfully' })
  async create(
    @Body() createUserDto: UserDto,
  ): Promise<IResponse<{ user: User }>> {
    const user = await this.userService.create(createUserDto);

    return {
      statusCode: HttpStatus.CREATED,
      message: 'User created successfully',
      payload: { user },
    };
  }

  //get all users
  @Get('job-seekers')
  @ApiResponse({ status: 200, description: 'Fetched all users successfully' })
  async getAllUsers(): Promise<IResponse<User[]>> {
    const users = await this.userService.getAllJobSeekers();

    return {
      statusCode: HttpStatus.OK,
      message: 'Fetched all users successfully',
      payload: users,
    };
  }

  // GET PROFILE
  @Get('profile')
  @UseGuards(JwtAuthGuard)
  async getProfile(@Req() req): Promise<IResponse<UserProfile>> {
    const profile = await this.userService.getProfile(req.user.sub);

    return {
      statusCode: HttpStatus.OK,
      message: 'User profile retrieved successfully',
      payload: profile,
    };
  }

  // UPDATE PROFILE
  @Put('profile')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(FileInterceptor('file', pdfMulterConfig))
  async updateProfile(
    @Req() req,
    @Body() updateData: UpdateProfileDto,
    @UploadedFile() file?: Express.Multer.File,
  ): Promise<IResponse<UserProfile>> {
    const updatedProfile = await this.userService.updateProfile(
      req.user.sub,
      updateData,
      file,
    );

    return {
      statusCode: HttpStatus.OK,
      message: 'Profile updated successfully',
      payload: updatedProfile,
    };
  }

  // DELETE USER
  @Delete('profile')
  @UseGuards(JwtAuthGuard)
  async deleteUser(@Req() req): Promise<IResponse<{ message: string }>> {
    const result = await this.userService.deleteUser(req.user.sub);

    return {
      statusCode: HttpStatus.OK,
      message: 'User deleted successfully',
      payload: result,
    };
  }

  // SAVE JOB
  @Post('save-job/:jobId')
  @UseGuards(JwtAuthGuard)
  async saveJob(
    @Req() req,
    @Param('jobId') jobId: string,
  ): Promise<IResponse<any>> {
    const result = await this.userService.saveJob(req.user.sub, jobId);

    return {
      statusCode: HttpStatus.OK,
      message: 'Job saved successfully',
      payload: result,
    };
  }

  // UNSAVE JOB
  @Delete('unsave-job/:jobId')
  @UseGuards(JwtAuthGuard)
  async unsaveJob(
    @Req() req,
    @Param('jobId') jobId: string,
  ): Promise<IResponse<any>> {
    const result = await this.userService.unsaveJob(req.user.sub, jobId);

    return {
      statusCode: HttpStatus.OK,
      message: 'Job removed from saved list',
      payload: result,
    };
  }

  // GET SAVED JOBS
  @Get('saved-jobs')
  @UseGuards(JwtAuthGuard)
  async getSavedJobs(@Req() req): Promise<IResponse<any>> {
    const jobs = await this.userService.getSavedJobs(req.user.sub);

    return {
      statusCode: HttpStatus.OK,
      message: 'Saved jobs fetched successfully',
      payload: jobs,
    };
  }
}
