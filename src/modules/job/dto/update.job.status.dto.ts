import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean } from 'class-validator';

export class UpdateJobStatusDto {
  @ApiProperty({ example: true })
  @IsBoolean()
  isActive: boolean;
}
