import { ApiProperty } from "@nestjs/swagger";
import { IsEmail, IsNotEmpty, Length } from 'class-validator';

export class LoginDto{
    @IsEmail({}, { message: 'Please provide a valid email address' })
    @IsNotEmpty()
    @Length(1, 254)
    @ApiProperty({ example: 'john.doe@example.com', description: 'The email of the user' })
    email:string;

    @IsNotEmpty()
    @Length(1, 100, { message: 'Password must be between 1 and 100 characters' })
    @ApiProperty({ example: 'StrongP@ssw0rd!', description: 'The password of the user' })
    password:string;
}