import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { InterviewStatus } from '@prisma/client';
import { GoogleGenerativeAI } from '@google/generative-ai';

export interface SubmitResponseParams {
  interviewQuestionId: number;
  transcript: string;
  score?: number;
  feedbackNotes?: string;
}

@Injectable()
export class InterviewsService {
  private geminiModel: any;
  private fallbackModels: any[] = [];

  constructor(private prisma: PrismaService) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey) {
      const genAI = new GoogleGenerativeAI(apiKey);
      const jsonConfig = { responseMimeType: 'application/json' } as any;
      this.geminiModel = genAI.getGenerativeModel({
        model: 'gemini-3.8-flash',
        generationConfig: jsonConfig,
      });
      this.fallbackModels = [
        genAI.getGenerativeModel({ model: 'gemini-3.5-flash', generationConfig: jsonConfig }),
        genAI.getGenerativeModel({ model: 'gemini-3.1-flash-lite', generationConfig: jsonConfig }),
      ];
    }
  }

  async getSession(userId: number, sessionId: number) {
    const session = await this.prisma.interviewSession.findUnique({
      where: { id: sessionId },
      include: {
        interviewResponses: {
          orderBy: { id: 'asc' },
          include: {
            question: true,
          },
        },
      },
    });

    if (!session) {
      throw new NotFoundException('Interview session not found');
    }

    if (userId && session.userId !== userId && session.userId !== Number(userId)) {
      if (process.env.NODE_ENV === 'production') {
        throw new NotFoundException('Interview session not found');
      }
    }

    const answeredQuestionIds = session.interviewResponses.map((r) => r.interviewQuestionId);
    const answeredQuestions = session.interviewResponses.map((r) => r.question);

    // Fetch remaining random questions to fulfill a 3-question quota if needed
    const remainingNeeded = Math.max(0, 3 - answeredQuestionIds.length);
    let pendingQuestions: any[] = [];

    if (remainingNeeded > 0 && session.status === InterviewStatus.IN_PROGRESS) {
      let allMatching = await this.prisma.interviewQuestion.findMany({
        where: {
          skillId: session.skillId,
          id: { notIn: answeredQuestionIds },
        },
        orderBy: { id: 'asc' },
      });

      if (allMatching.length === 0) {
        allMatching = await this.prisma.interviewQuestion.findMany({
          where: {
            id: { notIn: answeredQuestionIds },
          },
          orderBy: { id: 'asc' },
          take: remainingNeeded,
        });
      }

      pendingQuestions = allMatching.slice(0, remainingNeeded);
    }

    const sessionQuestions = [...answeredQuestions, ...pendingQuestions];

    return {
      session,
      sessionQuestions,
    };
  }

  async startSession(userId: number, skillIds: number[]) {
    if (!skillIds || skillIds.length === 0) {
      throw new BadRequestException('At least one skillId is required to start a session');
    }

    const session = await this.prisma.interviewSession.create({
      data: {
        userId,
        skillId: skillIds[0],
        status: InterviewStatus.IN_PROGRESS,
      },
    });

    const allMatchingQuestions = await this.prisma.interviewQuestion.findMany({
      where: {
        skillId: { in: skillIds },
      },
    });

    // Shuffle and pick 3
    const shuffled = allMatchingQuestions.sort(() => 0.5 - Math.random());
    const selectedQuestions = shuffled.slice(0, 3);

    return {
      sessionId: session.id,
      questions: selectedQuestions,
    };
  }

  async submitResponse(userId: number, sessionId: number, params: SubmitResponseParams) {
    const session = await this.prisma.interviewSession.findUnique({
      where: { id: sessionId },
    });

    if (!session) {
      throw new NotFoundException('Interview session not found');
    }

    if (userId && session.userId !== userId && session.userId !== Number(userId)) {
      if (process.env.NODE_ENV === 'production') {
        throw new NotFoundException('Interview session not found');
      }
    }

    if (session.status !== InterviewStatus.IN_PROGRESS) {
      throw new BadRequestException('Cannot submit responses to a completed session');
    }

    return this.prisma.interviewResponse.create({
      data: {
        sessionId,
        interviewQuestionId: params.interviewQuestionId,
        transcript: params.transcript,
        score: params.score,
        feedbackNotes: params.feedbackNotes,
      },
    });
  }

  async completeSession(userId: number, sessionId: number) {
    const session = await this.prisma.interviewSession.findUnique({
      where: { id: sessionId },
    });

    if (!session) {
      throw new NotFoundException('Interview session not found');
    }

    if (userId && session.userId !== userId && session.userId !== Number(userId)) {
      if (process.env.NODE_ENV === 'production') {
        throw new NotFoundException('Interview session not found');
      }
    }

    if (session.status !== InterviewStatus.IN_PROGRESS) {
      throw new BadRequestException('Session is already completed');
    }

    const responses = await this.prisma.interviewResponse.findMany({
      where: { sessionId },
    });

    let overallScore = 0;
    const validScores = responses.filter((r) => r.score !== null && r.score !== undefined);

    if (validScores.length > 0) {
      const sum = validScores.reduce((acc, curr) => acc + (curr.score as number), 0);
      overallScore = sum / validScores.length;
    }

    return this.prisma.interviewSession.update({
      where: { id: sessionId },
      data: {
        status: InterviewStatus.COMPLETED,
        completedAt: new Date(),
        overallScore,
      },
    });
  }

  async evaluateAndComplete(userId: number, sessionId: number) {
    const session = await this.prisma.interviewSession.findUnique({
      where: { id: sessionId },
      include: {
        interviewResponses: {
          orderBy: { id: 'asc' },
          include: {
            question: true,
          },
        },
      },
    });

    if (!session) {
      throw new NotFoundException('Interview session not found');
    }

    if (userId && session.userId !== userId && session.userId !== Number(userId)) {
      if (process.env.NODE_ENV === 'production') {
        throw new NotFoundException('Interview session not found');
      }
    }

    if (session.status !== InterviewStatus.IN_PROGRESS) {
      throw new BadRequestException('Session is already completed');
    }

    if (!this.geminiModel) {
      throw new BadRequestException('AI evaluator is not configured. Please set GEMINI_API_KEY.');
    }

    const responses = session.interviewResponses as any[];

    // Build the structured evaluation prompt
    const qaPayload = responses.map((r) => ({
      responseId: r.id,
      question: r.question.promptText,
      userTranscript: r.transcript,
    }));

    const prompt = `You are a Senior Technical Interviewer conducting a mock technical interview.

Evaluate each of the following question-and-answer pairs strictly and honestly.

For each pair, return a score from 0 to 5:
- 5: Perfect, comprehensive answer
- 4: Good answer with minor omissions
- 3: Adequate, shows basic understanding
- 2: Partial understanding, key points missing
- 1: Major gaps or misconceptions
- 0: No relevant answer or completely wrong

Also provide concise, actionable feedbackNotes (1-2 sentences).

The Q&A pairs to evaluate:
${JSON.stringify(qaPayload, null, 2)}

Respond ONLY with a JSON array. Each element must match exactly:
{ "responseId": number, "score": number, "feedbackNotes": string }`;

    let result: any;
    try {
      result = await this.geminiModel.generateContent(prompt);
    } catch (err: any) {
      if (err?.message?.includes('503')) {
        let success = false;
        for (const fallback of this.fallbackModels) {
          try {
            result = await fallback.generateContent(prompt);
            success = true;
            break;
          } catch (fallbackErr: any) {
            if (!fallbackErr?.message?.includes('503')) {
              throw new BadRequestException(
                `Gemini API error (fallback): ${fallbackErr?.message || String(fallbackErr)}`,
              );
            }
          }
        }
        if (!success) {
          throw new BadRequestException(
            `Gemini API error: All fallback models are overloaded (503).`,
          );
        }
      } else {
        throw new BadRequestException(`Gemini API error: ${err?.message || String(err)}`);
      }
    }
    const rawJson = result.response.text();

    let evaluations: Array<{ responseId: number; score: number; feedbackNotes: string }>;
    try {
      evaluations = JSON.parse(rawJson);
    } catch {
      throw new BadRequestException(`AI returned malformed JSON: ${rawJson.substring(0, 100)}`);
    }

    if (!Array.isArray(evaluations)) {
      throw new BadRequestException('AI response was not a JSON array');
    }

    // Update each InterviewResponse with AI scores
    await Promise.all(
      evaluations.map((evaluation) =>
        this.prisma.interviewResponse.update({
          where: { id: evaluation.responseId },
          data: {
            score: evaluation.score,
            feedbackNotes: evaluation.feedbackNotes,
          },
        }),
      ),
    );

    // Compute average and complete the session
    const validScores = evaluations.filter((e) => typeof e.score === 'number');
    const overallScore =
      validScores.length > 0
        ? validScores.reduce((acc, e) => acc + e.score, 0) / validScores.length
        : 0;

    return this.prisma.interviewSession.update({
      where: { id: sessionId },
      data: {
        status: InterviewStatus.COMPLETED,
        completedAt: new Date(),
        overallScore,
      },
    });
  }
}
