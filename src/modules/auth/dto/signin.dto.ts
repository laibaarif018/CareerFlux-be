import { IsEmail, IsNotEmpty, Matches, Length, Validate } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { IsStrongPassword } from '../../../utils/validators/password-strength.validator';

export class SignInDto{
    @IsNotEmpty()
    @Length(2, 50)
    @Matches(/^[a-zA-Z\s]+$/, {
      message: 'Name must contain only letters and spaces'
    })
    @ApiProperty({ example: 'John Doe', description: 'The full name of the user' })
    name:string;

    @IsEmail({}, { message: 'Please provide a valid email address' })
    @IsNotEmpty()
    @Length(1, 254)
    @ApiProperty({ example: 'john.doe@example.com', description: 'The email of the user' })
    email:string;

    @IsNotEmpty()
    @Validate(IsStrongPassword)
    @ApiProperty({ example: 'StrongP@ssw0rd!', description: 'The password of the user' })
    password:string;

    @IsNotEmpty()
    @Validate(IsStrongPassword)
    @ApiProperty({ example: 'StrongP@ssw0rd!', description: 'The confirmation password of the user' })
    confirmPassword:string;

    // @IsNotEmpty()
    // @ApiProperty({ example: 'user', description: 'The role of the user' })
    // role:string;
}