import { ApiProperty } from '@nestjs/swagger';

export class TtsDto {
  @ApiProperty({
    description: 'The text to synthesize into speech audio',
    example: 'Welcome to your mock interview. Tell me about yourself.',
  })
  text!: string;
}
