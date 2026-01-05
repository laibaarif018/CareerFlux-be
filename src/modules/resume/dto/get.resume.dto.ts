import { ApiProperty } from '@nestjs/swagger';

export class UserResumeResponseDto {
  @ApiProperty({
    description: 'Original name of the uploaded resume file',
    example: 'Senior_Frontend_Developer.pdf',
  })
  fileName: string;

  @ApiProperty({
    description: 'Date when the resume was uploaded',
    example: '2025-01-01T10:30:00.000Z',
    type: String,
    format: 'date-time',
  })
  uploadedAt: Date;

  @ApiProperty({
    description: 'Latest resume analysis score. If not analyzed yet, returns "Not analyzed yet"',
    oneOf: [
      { type: 'number', example: 82 },
      { type: 'string', example: 'Not analyzed yet' },
    ],
  })
  latestScore: number | string;

  @ApiProperty({
    description: 'Cloudinary URL of the uploaded resume file',
    example: 'https://res.cloudinary.com/demo/raw/upload/resume.pdf',
  })
  fileUrl: string;
}
