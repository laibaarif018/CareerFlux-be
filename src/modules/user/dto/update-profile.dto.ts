import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsArray, IsObject, ValidateNested, IsEnum, IsNotEmpty, IsNumber, IsOptional } from 'class-validator';
import { Type } from 'class-transformer';

export class UpdateProfileDto {
  @ApiProperty({ example: 'John Doe', description: 'User name', required: false })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiProperty({ example: '+1234567890', description: 'Phone number', required: false })
  @IsOptional()
  @IsString()
  phoneNumber?: string;

  @ApiProperty({ example: 'New York, USA', description: 'User location', required: false })
  @IsOptional()
  @IsString()
  location?: string;

  @ApiProperty({ 
    example: 'junior', 
    description: 'Experience level', 
    enum: ['fresher', 'junior', 'mid', 'senior'],
    required: false 
  })
  @IsOptional()
  @IsEnum(['fresher', 'junior', 'mid', 'senior'])
  experienceLevel?: string;

  @ApiProperty({ 
    example: ['Software Engineer', 'Frontend Developer'], 
    description: 'Preferred job roles',
    required: false 
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  preferredRoles?: string[];

  @ApiProperty({ 
    example: ['Technology', 'Finance'], 
    description: 'Preferred industries',
    required: false 
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  preferredIndustries?: string[];

  @ApiProperty({ 
    example: ['New York', 'Remote'], 
    description: 'Preferred work locations',
    required: false 
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  preferredLocations?: string[];

  @ApiProperty({ 
    example: { min: "$ 5000" }, 
    description: 'Preferred minimum salary ',
    required: false 
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  minimumSalaryExpected?: number;

}