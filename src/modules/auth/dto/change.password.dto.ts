import { ApiProperty } from '@nestjs/swagger';
import { IsString, MinLength } from 'class-validator';

export class ChangePasswordDto {
  @IsString()
  @ApiProperty({ example: 'OldPassword@123', description: 'The current password of the user' })
  currentPassword: string;

  @IsString()
  @MinLength(8)
    @ApiProperty({ example: 'NewPassword@123', description: 'The new password to set for the user' })
  newPassword: string;
}
