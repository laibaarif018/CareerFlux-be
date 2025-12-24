import { ApiProperty } from "@nestjs/swagger";
import { IsEmail, IsNotEmpty } from "class-validator";

export class EmailCheckDto{
    @IsEmail({}, { message: 'Enter valid email' })
    @IsNotEmpty({ message: 'Email is required' })
    @ApiProperty({ example: 'john.doe@example.com', description: 'The email to check' })
    email: string;
}