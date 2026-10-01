import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../lib/api-client';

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
      const { data } = await apiClient.get(`/interviews/${sessionId}`);
      return data; // { session: { ... }, pendingQuestions: [] }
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
      const { data } = await apiClient.post(`/interviews/${sessionId}/submit-response`, {
        interviewQuestionId,
        transcript,
        score,
      });
      return data;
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
      const { data } = await apiClient.post(`/interviews/${sessionId}/complete`);
      return data;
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
