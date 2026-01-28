import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsEnum, IsNotEmpty } from 'class-validator';

export enum ResendCodePurpose {
  VERIFICATION = 'verification',
  FORGOT_PASSWORD = 'forgot_password',
}

export class ResendCodeDto {
  @IsEmail()
  @IsNotEmpty()
  @ApiProperty({
    example: 'john.doe@example.com',
    description: 'The email of the user',
  })
  email: string;

  @IsEnum(ResendCodePurpose)
  @IsNotEmpty()
  @ApiProperty({
    example: 'verification or forgot_password',
    description: 'The purpose of resend code',
  })
  purpose: ResendCodePurpose;
}
