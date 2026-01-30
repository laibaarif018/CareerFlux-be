import { IsEmail, IsNotEmpty, IsString, Length, Validate } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { IsStrongPassword } from '../../../utils/validators/password-strength.validator';

export class UserDto {
  @ApiProperty({ example: 'John Doe', description: 'The name of the user' })
  @IsNotEmpty()
  @IsString()
  @Length(2, 50)
  @ApiProperty({ example: 'John Doe', description: 'The full name of the user' })
  name: string;

  @ApiProperty({ example: 'john.doe@example.com', description: 'The email of the user' })
  @IsNotEmpty()
  @IsEmail({}, { message: 'Please provide a valid email address' })
  @Length(1, 254)
  email: string;

  @ApiProperty({ example: 'StrongP@ssw0rd!', description: 'The password of the user' })
  @IsNotEmpty()
  @Validate(IsStrongPassword)
  password: string;

  @ApiProperty({ example: 'StrongP@ssw0rd!', description: 'The password of the user' })
  @IsNotEmpty()
  @Validate(IsStrongPassword)
  confirmPassword: string;

  verificationCode?: string;

  emailVerifiedAt?: Date;

  isPasswordSet?: boolean;

   role?: string
}
