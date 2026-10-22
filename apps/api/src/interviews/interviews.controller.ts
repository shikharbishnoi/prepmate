import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  UseGuards,
  ParseIntPipe,
  Inject,
  StreamableFile,
  Header,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiBody } from '@nestjs/swagger';
import { InterviewsService } from './interviews.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { StartSessionDto, SubmitResponseDto } from './dto/interview.dto.js';
import { TtsDto } from './dto/tts.dto.js';
import type { ITtsProvider } from './interfaces/tts-provider.interface.js';

@ApiTags('Interviews')
@ApiBearerAuth()
@Controller('interviews')
export class InterviewsController {
  constructor(
    private readonly interviewsService: InterviewsService,
    @Inject('TTS_PROVIDER') private readonly ttsProvider: ITtsProvider,
  ) {}

  @Get(':sessionId')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Get an interview session with its responses and pending questions' })
  getSession(@CurrentUser() user: any, @Param('sessionId', ParseIntPipe) sessionId: number) {
    return this.interviewsService.getSession(user.sub, sessionId);
  }

  @Post('start')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Start a new mock interview session' })
  @ApiBody({ type: StartSessionDto })
  startSession(@CurrentUser() user: any, @Body() body: StartSessionDto) {
    return this.interviewsService.startSession(user.sub, body.skillIds);
  }

  @Post(':sessionId/submit-response')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Submit a transcribed response for an interview question' })
  @ApiBody({ type: SubmitResponseDto })
  submitResponse(
    @CurrentUser() user: any,
    @Param('sessionId', ParseIntPipe) sessionId: number,
    @Body() body: SubmitResponseDto,
  ) {
    return this.interviewsService.submitResponse(user.sub, sessionId, body);
  }

  @Post(':sessionId/complete')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({
    summary: 'Complete an in-progress interview session and calculate the final score',
  })
  completeSession(@CurrentUser() user: any, @Param('sessionId', ParseIntPipe) sessionId: number) {
    return this.interviewsService.completeSession(user.sub, sessionId);
  }

  @Post(':sessionId/evaluate-and-complete')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({
    summary:
      'AI Evaluator (Simulator Mode): evaluate all transcripts with Gemini and complete the session',
  })
  evaluateAndComplete(
    @CurrentUser() user: any,
    @Param('sessionId', ParseIntPipe) sessionId: number,
  ) {
    return this.interviewsService.evaluateAndComplete(user.sub, sessionId);
  }

  @Post('tts')
  @ApiOperation({ summary: 'Synthesize text to speech audio (MP3)' })
  @ApiBody({ type: TtsDto })
  @Header('Content-Type', 'audio/mpeg')
  async synthesize(@Body() body: TtsDto): Promise<StreamableFile> {
    const audioBuffer = await this.ttsProvider.synthesize(body.text);
    return new StreamableFile(audioBuffer);
  }
}
