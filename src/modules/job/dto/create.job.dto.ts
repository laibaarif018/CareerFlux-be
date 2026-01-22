import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsNumber,
  Min,
  IsEnum,
  IsArray,
  ArrayNotEmpty,
  IsOptional,
  Max,
} from 'class-validator';

export enum ExperienceLevel {
  ENTRY = 'Entry',
  MID = 'Mid',
  SENIOR = 'Senior',
  LEAD = 'Lead',
}

export enum JobType {
  FULL_TIME = 'Full-time',
  PART_TIME = 'Part-time',
  CONTRACT = 'Contract',
  LEAD = 'Lead',
}

export class CreateJobDto {
  @ApiProperty({ example: 'Software Engineer', description: 'Job title' })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty({
    example: 'Develop and maintain software applications...',
    description: 'Job description',
  })
  @IsString()
  @IsNotEmpty()
  description: string;

  // @ApiProperty({ example: '123', description: 'User ID' })
  // @IsString()
  // @IsNotEmpty()
  // userId: string;

  @ApiProperty({ example: 'Tech Corp', description: 'Company name' })
  @IsString()
  @IsNotEmpty()
  companyName: string;

  @ApiProperty({
    example: 'New York, NY, Remote/Onsite',
    description: 'Job location',
  })
  @IsString()
  @IsNotEmpty()
  location: string;

  @ApiProperty({
    example: 'Mid',
    description: 'Experience level',
    enum: ExperienceLevel,
  })
  @IsEnum(ExperienceLevel)
  @IsNotEmpty()
  experienceLevel: ExperienceLevel;

  @ApiProperty({
    example: 'Full-time',
    description: 'Job type',
    enum: JobType,
  })
  @IsEnum(JobType)
  @IsNotEmpty()
  jobType: JobType;

  @ApiProperty({ example: 70000, description: 'Minimum salary' })
  @IsNumber()
  @Min(0)
  minSalary: number;

  @ApiProperty({ example: 120000, description: 'Maximum salary' })
  @IsNumber()
  @Min(0)
  @Max(10000000) // Setting a reasonable upper limit
  maxSalary: number;

  @ApiProperty({
    example: ['JavaScript', 'TypeScript', 'NestJS'],
    description: 'Required skills',
    type: [String],
  })
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  skills: string[];

  @ApiProperty({
    example: ["Bachelor's degree in Computer Science", '5+ years experience'],
    description: 'Required qualifications',
    type: [String],
  })
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  qualifications: string[];
}
