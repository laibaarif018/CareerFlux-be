import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, MinLength } from 'class-validator';

export class ResetPasswordDto {
  @IsEmail()
  @IsNotEmpty()
  @ApiProperty({ example: 'user@example.com' })
  email: string;

  @IsNotEmpty()
  @ApiProperty({ example: '123456' })
  code: string;

  @IsNotEmpty()
  @MinLength(8)
  @ApiProperty({ example: 'newPassword@123' })
  newPassword: string;

  @IsNotEmpty()
  @MinLength(8)
  @ApiProperty({ example: 'newPassword@123' })
  confirmPassword: string;
}
