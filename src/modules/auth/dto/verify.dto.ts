import { IsEmail, IsNotEmpty, Length, Matches } from 'class-validator';

export class VerifyDto {
  @IsEmail({}, { message: 'Please provide a valid email address' })
  @IsNotEmpty()
  @Length(1, 254)
  email: string;

  @IsNotEmpty()
  @Length(6, 6, { message: 'Verification code must be exactly 6 digits' })
  @Matches(/^\d+$/, { message: 'Verification code must contain only digits' })
  code: string;
}
