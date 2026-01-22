import { ApiProperty } from '@nestjs/swagger';

export class AnalysiseDto {
  @ApiProperty({
    description: 'Parsed text of resume',
    example: 'Json response',
  })
  text: string;
}