import {
  Controller,
  Get,
  Param,
  Body,
  Post,
  Put,
  Req,
  UseGuards,
  HttpStatus,
  Delete,
} from '@nestjs/common';
import { ApiResponse } from '@nestjs/swagger';
import { UserService } from './user.service';
import { User } from './user.schema';
import { UserDto } from './dto/user.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { JwtAuthGuard } from '../auth/jwt/jwt.auth.gaurd';
import { DeleteUserResponseDto } from './dto/delete-user.dto';

interface IResponse<T> {
  statusCode: number;
  message: string;
  payload?: T;
}

@Controller('user')
export class UserController {
  constructor(private readonly userService: UserService) {}
  @Post()
  @ApiResponse({ status: 201, description: 'User created successfully' })
  async create(
    @Body() createUserDto: UserDto,
  ): Promise<IResponse<{ user: User }>> {
    const user = await this.userService.create(createUserDto);
    return {
      statusCode: HttpStatus.OK,
      message: 'User created successfully',
      payload: { user },
    };
  }

  @Get('profile')
  @UseGuards(JwtAuthGuard)
  @ApiResponse({
    status: 200,
    description: 'User profile retrieved successfully',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async getProfile(@Req() req): Promise<IResponse<{ user: User }>> {
    const user = await this.userService.findUser(req.user.sub);

    return {
      statusCode: HttpStatus.OK,
      message: 'User profile retrieved successfully',
      payload: { user },
    };
  }

  @Put('profile')
  @UseGuards(JwtAuthGuard)
  @ApiResponse({ status: 200, description: 'Profile updated successfully' })
  @ApiResponse({ status: 404, description: 'User not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async updateProfile(
    @Req() req,
    @Body() updateData: UpdateProfileDto,
  ): Promise<IResponse<{ updatedUser: User }>> {
    const updatedUser = await this.userService.updateProfile(
      req.user.sub,
      updateData,
    );
    return {
      statusCode: HttpStatus.OK,
      message: 'Profile updated successfully',
      payload: { updatedUser },
    };
  }

  @Delete('profile')
  @UseGuards(JwtAuthGuard)
  @ApiResponse({ status: 200, description: 'User deleted successfully' })
  @ApiResponse({ status: 404, description: 'User not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async deleteUser(
    @Req() req,
  ): Promise<IResponse<{ userId: string; email: string }>> {
    const deletedUser = await this.userService.deleteUser(req.user.sub);
    return {
      statusCode: HttpStatus.OK,
      message: 'User deleted successfully',
      payload: {
        userId: deletedUser._id.toString(),
        email: deletedUser.email
      },
    };
  }
}
