import { ApiProperty } from "@nestjs/swagger";
import { IsEmail, IsNotEmpty } from 'class-validator';

export class LoginDto{
    @IsEmail()
    @IsNotEmpty()
    @ApiProperty({ example: 'john.doe@example.com', description: 'The email of the user' })
    email:string;

    @IsNotEmpty()
    @ApiProperty({ example: 'StrongP@ssw0rd!', description: 'The password of the user' })
    password:string;
}