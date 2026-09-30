import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class StartSessionDto {
  @ApiProperty({
    description: 'Array of Skill IDs to pull interview questions from',
    example: [1, 2],
    type: [Number],
  })
  skillIds!: number[];
}

export class SubmitResponseDto {
  @ApiProperty({
    description: 'The ID of the InterviewQuestion being answered',
    example: 10,
  })
  interviewQuestionId!: number;

  @ApiProperty({
    description: 'The transcribed text of the user response',
    example: 'A closure is a function having access to the parent scope.',
  })
  transcript!: string;

  @ApiPropertyOptional({
    description:
      'The self-assessed score (0-5). Omit in Simulator Mode — the AI evaluator sets this.',
    example: 4,
    minimum: 0,
    maximum: 5,
  })
  score?: number;

  @ApiPropertyOptional({
    description: 'Additional feedback or hints from the LLM',
    example: 'Good answer, but mention lexical scoping next time.',
  })
  feedbackNotes?: string;
}
