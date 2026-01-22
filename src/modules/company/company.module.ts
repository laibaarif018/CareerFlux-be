import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Company, CompanySchema } from './schemas/company.schema';
import { CompanyService } from './company.service';
import { User, UserSchema } from '../user/schemas/user.schema';
import { CloudinaryService } from 'src/config/cloudinary';
import { CompanyController } from './company.controller';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Company.name, schema: CompanySchema },
      { name: User.name, schema: UserSchema },
    ]),
  ],
  controllers: [CompanyController],
  providers: [CompanyService, CloudinaryService],
  exports: [CompanyService],
})
export class CompanyModule {}
