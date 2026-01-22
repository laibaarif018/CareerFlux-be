import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Company, CompanyDocument } from './schemas/company.schema';
import { User, UserDocument } from '../user/schemas/user.schema';
import { CloudinaryService } from '../../config/cloudinary';
import { UpdateCompanyDto } from './dto/update.company.dto';

@Injectable()
export class CompanyService {
  constructor(
    @InjectModel(Company.name) private companyModel: Model<CompanyDocument>,
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    private cloudinaryService: CloudinaryService,
  ) {}

  async create(userId: Types.ObjectId) {
    await this.companyModel.create({
      userId,
    });
  }

  async findCompany(userId: Types.ObjectId): Promise<Company | null> {
    return this.companyModel.findOne({ userId });
  }

  async getCompanyProfile(userId: Types.ObjectId): Promise<Company> {
    console.log('Fetching profile for userId:', userId);
    const company = await this.companyModel.findOne({ userId });
    if (!company) {
      throw new NotFoundException('Company not found');
    }
    return company;
  }

  async updateCompanyProfile(
    userId: Types.ObjectId,
    updateData: UpdateCompanyDto,
    file?: Express.Multer.File,
  ): Promise<Company> {
    let logoUrl: string | undefined;

    console.log(
      'File received in service:',
      file ? file.originalname : 'No file',
    );
    const existingCompany = await this.companyModel.findOne({ userId });
    if (file) {
      try {
        const folder = `CareerFlux/companies/${userId}`;
        console.log('Uploading to Cloudinary...');

        const uploadResult = await this.cloudinaryService.uploadFile(
          file,
          folder,
        );
        logoUrl = uploadResult.secure_url;

        console.log('Upload successful:', logoUrl);

        // Delete old logo from Cloudinary if it exists
        if (existingCompany?.logoUrl) {
          try {
            // Extract public_id from Cloudinary URL
            const publicId = this.extractPublicIdFromUrl(
              existingCompany.logoUrl,
            );
            if (publicId) {
              await this.cloudinaryService.deleteFile(publicId, 'image');
              console.log('Old logo deleted:', publicId);
            }
          } catch (deleteError) {
            console.error('Error deleting old logo:', deleteError);
            // Continue even if deletion fails
          }
        }
      } catch (uploadError) {
        console.error('Error uploading logo:', uploadError);
        throw new Error('Failed to upload logo');
      }
    }

    const companyFields = [
      'companyName',
      'websiteUrl',
      'industry',
      'companySize',
      'description',
      'contactName',
      'contactNumber',
      'contactEmail',
    ];

    const companyUpdate: Record<string, any> = {};

    // Only include fields that are provided
    for (const key of Object.keys(updateData)) {
      if (companyFields.includes(key) && updateData[key] !== undefined) {
        companyUpdate[key] = updateData[key];
      }
    }

    // Add logo URL if uploaded
    if (logoUrl) {
      companyUpdate.logoUrl = logoUrl;
    }

    console.log('Company update data:', companyUpdate);

    // Upsert company document
    const updatedCompany = await this.companyModel.findOneAndUpdate(
      { userId },
      { $set: companyUpdate },
      { new: true, upsert: true },
    );

    if (!updatedCompany) {
      throw new NotFoundException('Company not found after update');
    }

    return updatedCompany;
  }

  async deleteCompany(userId: Types.ObjectId) {
    // Get company to delete logo from Cloudinary
    const company = await this.companyModel.findOne({ userId });

    if (company?.logoUrl) {
      try {
        const publicId = this.extractPublicIdFromUrl(company.logoUrl);
        if (publicId) {
          await this.cloudinaryService.deleteFile(publicId, 'image');
        }
      } catch (error) {
        console.error('Error deleting logo during company deletion:', error);
      }
    }

    await this.companyModel.deleteOne({ userId });
  }

  /**
   * Extract Cloudinary public_id from URL
   * Example URL: https://res.cloudinary.com/demo/image/upload/v1234567890/CareerFlux/companies/123/logo.jpg
   * Returns: CareerFlux/companies/123/logo
   */
  private extractPublicIdFromUrl(url: string): string | null {
    try {
      const parts = url.split('/upload/');
      if (parts.length < 2) return null;

      // Remove version number (v1234567890) and get the path
      const pathParts = parts[1].split('/');
      pathParts.shift(); // Remove version

      // Join the rest and remove file extension
      const publicId = pathParts.join('/').replace(/\.[^/.]+$/, '');
      return publicId;
    } catch (error) {
      console.error('Error extracting public_id:', error);
      return null;
    }
  }
}
