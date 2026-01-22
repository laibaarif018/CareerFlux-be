import { ApiProperty, PartialType } from '@nestjs/swagger';
import { CreateJobDto, ExperienceLevel, JobType } from './create.job.dto';
import {
  IsString,
  IsOptional,
  IsNumber,
  Min,
  IsEnum,
  IsArray,
  IsNotEmpty,
  Max,
} from 'class-validator';

export class UpdateJobDto extends PartialType(CreateJobDto) {
  @ApiProperty({
    example: 'Software Engineer',
    description: 'Job title',
    required: false,
  })
  @IsString()
  @IsOptional()
  title?: string;

  @ApiProperty({
    example: 'Develop and maintain software applications...',
    description: 'Job description',
    required: false,
  })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({ example: '123', description: 'Company ID', required: false })
  @IsString()
  @IsOptional()
  companyId?: string;

  @ApiProperty({
    example: 'Tech Corp',
    description: 'Company name',
    required: false,
  })
  @IsString()
  @IsOptional()
  companyName?: string;

  @ApiProperty({
    example: 'New York, NY',
    description: 'Job location',
    required: false,
  })
  @IsString()
  @IsOptional()
  location?: string;

  @ApiProperty({
    example: 'Mid',
    description: 'Experience level',
    enum: ExperienceLevel,
    required: false,
  })
  @IsEnum(ExperienceLevel)
  @IsOptional()
  experienceLevel?: ExperienceLevel;

  @ApiProperty({
    example: 'Full-time',
    description: 'Job type',
    enum: JobType,
    required: false,
  })
  @IsEnum(JobType)
  @IsOptional()
  jobType?: JobType;

  @ApiProperty({
    example: 70000,
    description: 'Minimum salary',
    required: false,
  })
  @IsNumber()
  @Min(0)
  @IsOptional()
  minSalary?: number;

  @ApiProperty({
    example: 120000,
    description: 'Maximum salary',
    required: false,
  })
  @IsNumber()
  @Min(0)
  @Max(10000000) // Setting a reasonable upper limit
  @IsOptional()
  maxSalary?: number;

  @ApiProperty({
    example: ['JavaScript', 'TypeScript', 'NestJS'],
    description: 'Required skills',
    type: [String],
    required: false,
  })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  skills?: string[];

  @ApiProperty({
    example: ["Bachelor's degree in Computer Science", '5+ years experience'],
    description: 'Required qualifications',
    type: [String],
    required: false,
  })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  qualifications?: string[];
}
