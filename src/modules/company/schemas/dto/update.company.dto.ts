// update.company.dto.ts
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { 
  IsString, 
  IsEmail, 
  IsUrl, 
  IsOptional, 
  MinLength,
  Matches 
} from 'class-validator';

export class UpdateCompanyDto {
  @ApiProperty({ 
    description: 'Company name',
    example: 'Tech Corp Inc.'
  })
  @IsString()
  @MinLength(2, { message: 'Company name must be at least 2 characters' })
  companyName: string;

  @ApiProperty({ 
    description: 'Company website URL',
    example: 'https://example.com'
  })
  @IsUrl({}, { message: 'Please enter a valid URL' })
  websiteUrl: string;

  @ApiProperty({ 
    description: 'Industry',
    example: 'Technology'
  })
  @IsString()
  industry: string;

  @ApiProperty({ 
    description: 'Company size',
    example: '51-200'
  })
  @IsString()
  companySize: string;

  @ApiProperty({ 
    description: 'Company description',
    example: 'A leading tech company...'
  })
  @IsString()
  @MinLength(10, { message: 'Description must be at least 10 characters' })
  description: string;

  @ApiProperty({ 
    description: 'Primary contact name',
    example: 'John Doe'
  })
  @IsString()
  @MinLength(2, { message: 'Contact name must be at least 2 characters' })
  contactName: string;

  @ApiProperty({ 
    description: 'Contact email',
    example: 'contact@example.com'
  })
  @IsEmail({}, { message: 'Please enter a valid email address' })
  contactEmail: string;

  @ApiProperty({ 
    description: 'Contact phone number',
    example: '+1 (555) 000-0000'
  })
  @IsString()
  @Matches(/^[+]?[(]?[0-9]{1,4}[)]?[-\s.]?[(]?[0-9]{1,4}[)]?[-\s.]?[0-9]{1,9}$/, {
    message: 'Please enter a valid phone number'
  })
  contactNumber: string;

  @ApiPropertyOptional({
    type: 'string',
    format: 'binary',
    description: 'Company logo file (image)',
  })
  @IsOptional()
  logo?: any; // This is just for Swagger documentation
}