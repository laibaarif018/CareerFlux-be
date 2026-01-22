import {
  Controller,
  Body,
  Put,
  Req,
  UseGuards,
  HttpStatus,
  Delete,
  Get,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
} from '@nestjs/common';
import { ApiResponse, ApiTags, ApiConsumes } from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { CompanyService } from './company.service';
import { Company } from './schemas/company.schema';
import { JwtAuthGuard } from '../auth/jwt/jwt.auth.gaurd';
import { imageMulterConfig } from '../../config/multer';
import { UpdateCompanyDto } from './dto/update.company.dto';
import { Types } from 'mongoose';
import { IResponse } from '../../utils/IResponse';

@ApiTags('company')
@Controller('company')
export class CompanyController {
  constructor(private readonly companyService: CompanyService) {}

  // GET COMPANY PROFILE
  @Get('profile')
  @UseGuards(JwtAuthGuard)
  @ApiResponse({
    status: 200,
    description: 'Company profile retrieved successfully',
  })
  async getProfile(@Req() req): Promise<IResponse<Company>> {
    const company = await this.companyService.getCompanyProfile(
      new Types.ObjectId(req.user.sub),
    );

    return {
      statusCode: HttpStatus.OK,
      message: 'Company profile retrieved successfully',
      payload: company,
    };
  }

  // UPDATE COMPANY PROFILE
  @Put('profile')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(FileInterceptor('logo', imageMulterConfig))
  @ApiConsumes('multipart/form-data')
  @ApiResponse({
    status: 200,
    description: 'Company profile updated successfully',
  })
  async updateProfile(
    @Req() req,
    @Body() updateData: UpdateCompanyDto,
    @UploadedFile() file?: Express.Multer.File,
  ): Promise<IResponse<Company>> {
    const updatedCompany = await this.companyService.updateCompanyProfile(
      new Types.ObjectId(req.user.sub),
      updateData,
      file,
    );

    return {
      statusCode: HttpStatus.OK,
      message: 'Company profile updated successfully',
      payload: updatedCompany,
    };
  }

  // DELETE COMPANY
  @Delete('profile')
  @UseGuards(JwtAuthGuard)
  @ApiResponse({
    status: 200,
    description: 'Company profile deleted successfully',
    schema: {
      example: { message: 'Company profile deleted successfully' },
    },
  })
  async deleteCompany(@Req() req): Promise<IResponse<{ message: string }>> {
    await this.companyService.deleteCompany(req.user.sub);

    return {
      statusCode: HttpStatus.OK,
      message: 'Company profile deleted successfully',
    };
  }
}
