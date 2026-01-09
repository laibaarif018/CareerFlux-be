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
import { UpdateCompanyDto } from './schemas/dto/update.company.dto';

interface IResponse<T> {
  statusCode: number;
  message: string;
  payload?: T;
}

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
    const company = await this.companyService.getCompanyProfile(req.user.sub);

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
  @ApiConsumes('multipart/form-data') // Important for Swagger documentation
  @ApiResponse({
    status: 200,
    description: 'Company profile updated successfully',
  })
  async updateProfile(
    @Req() req,
    @Body() updateData: UpdateCompanyDto,
    @UploadedFile() file?: Express.Multer.File,
  ): Promise<IResponse<Company>> {
    // Log for debugging
    console.log('Received file:', file ? file.originalname : 'No file');
    console.log('Update data:', updateData);

    try {
      const updatedCompany = await this.companyService.updateCompanyProfile(
        req.user.sub,
        updateData,
        file,
      );

      return {
        statusCode: HttpStatus.OK,
        message: 'Company profile updated successfully',
        payload: updatedCompany,
      };
    } catch (error) {
      console.error('Error updating company profile:', error);
      throw new BadRequestException(
        error.message || 'Failed to update company profile'
      );
    }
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