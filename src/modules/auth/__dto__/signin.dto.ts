import { IsEmail, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class SignInDto{
    @IsNotEmpty()
    @ApiProperty({ example: 'John Doe', description: 'The full name of the user' })
    name:string;

    @IsEmail()
    @IsNotEmpty()
    @ApiProperty({ example: 'john.doe@example.com', description: 'The email of the user' })
    email:string;

    @IsNotEmpty()
    @ApiProperty({ example: 'StrongP@ssw0rd!', description: 'The password of the user' })
    password:string;

    @IsNotEmpty()
    @ApiProperty({ example: 'StrongP@ssw0rd!', description: 'The confirmation password of the user' })
    confirmPassword:string;

    // @IsNotEmpty()
    // @ApiProperty({ example: 'user', description: 'The role of the user' })
    // role:'user' | 'company';
}