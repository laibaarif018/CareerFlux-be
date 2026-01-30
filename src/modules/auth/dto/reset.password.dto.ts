import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, Length, Matches, Validate } from 'class-validator';
import { IsStrongPassword } from '../../../utils/validators/password-strength.validator';

export class ResetPasswordDto {
  @IsEmail({}, { message: 'Please provide a valid email address' })
  @IsNotEmpty()
  @Length(1, 254)
  @ApiProperty({ example: 'user@example.com' })
  email: string;

  @IsNotEmpty()
  @Length(6, 6, { message: 'Verification code must be exactly 6 digits' })
  @Matches(/^\d+$/, { message: 'Verification code must contain only digits' })
  @ApiProperty({ example: '123456' })
  code: string;

  @IsNotEmpty()
  @Validate(IsStrongPassword)
  @ApiProperty({ example: 'newPassword@123' })
  newPassword: string;

  @IsNotEmpty()
  @Validate(IsStrongPassword)
  @ApiProperty({ example: 'newPassword@123' })
  confirmPassword: string;
}
