import { ApiProperty } from '@nestjs/swagger';
import { Types } from 'mongoose';
export class DeleteResumeResponseDto {
  @ApiProperty({
    description: 'Status code of the response',
    example: 200,
  })
  statusCode: number;

  @ApiProperty({
    description: 'Message indicating the result of the operation',
    example: 'Resume deleted successfully',
  })
  message: string;

  @ApiProperty({
    description: 'ID of the deleted resume',
    example: '507f1f77bcf86cd799439011',
  })
  resumeId: Types.ObjectId;

  @ApiProperty({
    description: 'Name of the deleted resume file',
    example: 'Senior_Frontend_Developer.pdf',
  })
  fileName: string;
}