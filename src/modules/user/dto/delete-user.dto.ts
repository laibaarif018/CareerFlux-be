import { ApiProperty } from '@nestjs/swagger';
import { Types } from 'mongoose';

export class DeleteUserResponseDto {
  @ApiProperty({
    description: 'Status code of the response',
    example: 200,
  })
  statusCode: number;

  @ApiProperty({
    description: 'Message indicating the result of the operation',
    example: 'User deleted successfully',
  })
  message: string;

  @ApiProperty({
    description: 'ID of the deleted user',
    example: '507f1f77bcf86cd799439011',
  })
  userId: Types.ObjectId;

  @ApiProperty({
    description: 'Email of the deleted user',
    example: 'john.doe@example.com',
  })
  email: string;
}