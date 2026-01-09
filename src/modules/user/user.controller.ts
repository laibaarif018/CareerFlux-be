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

interface IResponse<T> {
  statusCode: number;
  message: string;
  payload?: T;
}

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
  async deleteUser(
    @Req() req,
  ): Promise<IResponse<{ message: string }>> {
    const result = await this.userService.deleteUser(req.user.sub);

    return {
      statusCode: HttpStatus.OK,
      message: 'User deleted successfully',
      payload: result,
    };
  }
}
