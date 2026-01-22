import { IsEnum, IsOptional, IsString, IsObject } from 'class-validator';
import { ActivityType } from '../schema/activity.schema';

export class CreateActivityDto {
  @IsEnum(ActivityType)
  action: ActivityType;

  @IsOptional()
  @IsString()
  jobId?: string;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}
