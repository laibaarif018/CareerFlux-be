import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, MinLength } from 'class-validator';

export class ConnectGoogleDto {
  @IsEmail()
  @IsNotEmpty()
  @ApiProperty({ example: 'user@example.com' })
  email: string;

  @IsNotEmpty()
  @ApiProperty({ example: '123456' })
  code: string;
    
  @IsNotEmpty()
  @ApiProperty({ example: '123456798789' })
  googleId: string;
}
