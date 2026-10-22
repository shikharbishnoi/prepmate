import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../lib/api-client';
import {
  getInterviewSessionData,
  submitInterviewResponseAction,
  completeInterviewSessionAction,
} from '@web/actions/interview';

export function useStartInterview() {
  return useMutation({
    mutationFn: async (skillIds: number[]) => {
      const { data } = await apiClient.post('/interviews/start', { skillIds });
      return data; // { sessionId, questions }
    },
  });
}

export function useInterviewSession(sessionId: number) {
  return useQuery({
    queryKey: ['interview', sessionId],
    queryFn: async () => {
      try {
        const { data } = await apiClient.get(`/interviews/${sessionId}`);
        if (data?.sessionQuestions && data.sessionQuestions.length > 0) {
          return data;
        }
      } catch (err) {
        console.warn('API getSession failed, falling back to Server Action:', err);
      }
      // Resilient fallback: fetch session and questions directly from DB
      const serverData = await getInterviewSessionData(sessionId);
      if (serverData) {
        return serverData;
      }
      throw new Error(`Failed to load interview session ${sessionId}`);
    },
    enabled: !!sessionId,
  });
}

export function useSubmitResponse() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      sessionId,
      interviewQuestionId,
      transcript,
      score,
    }: {
      sessionId: number;
      interviewQuestionId: number;
      transcript: string;
      score?: number; // optional for Simulator mode
    }) => {
      try {
        const { data } = await apiClient.post(`/interviews/${sessionId}/submit-response`, {
          interviewQuestionId,
          transcript,
          score,
        });
        return data;
      } catch (err) {
        console.warn('API submitResponse failed, falling back to Server Action:', err);
        return await submitInterviewResponseAction({
          sessionId,
          interviewQuestionId,
          transcript,
          score,
        });
      }
    },
    onSuccess: (_, variables) => {
      // Invalidate the session to refresh the responses list if needed
      queryClient.invalidateQueries({ queryKey: ['interview', variables.sessionId] });
    },
  });
}

export function useCompleteInterview() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (sessionId: number) => {
      try {
        const { data } = await apiClient.post(`/interviews/${sessionId}/complete`);
        return data;
      } catch (err) {
        console.warn('API complete failed, falling back to Server Action:', err);
        return await completeInterviewSessionAction(sessionId);
      }
    },
    onSuccess: (_, sessionId) => {
      queryClient.invalidateQueries({ queryKey: ['interview', sessionId] });
    },
  });
}

export function useEvaluateAndComplete() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (sessionId: number) => {
      const { data } = await apiClient.post(`/interviews/${sessionId}/evaluate-and-complete`);
      return data;
    },
    onSuccess: (_, sessionId) => {
      queryClient.invalidateQueries({ queryKey: ['interview', sessionId] });
    },
  });
}
