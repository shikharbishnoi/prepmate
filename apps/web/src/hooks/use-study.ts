import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../lib/api-client';

export function useDueTopics() {
  return useQuery({
    queryKey: ['dueTopics'],
    queryFn: async () => {
      const { data } = await apiClient.get('/study/due');
      return data; // Array of items with nested topic info
    },
  });
}

export function useSkills() {
  return useQuery({
    queryKey: ['skills'],
    queryFn: async () => {
      const { data } = await apiClient.get('/skills');
      return data;
    },
  });
}

export function useTopics(skillId: number | null) {
  return useQuery({
    queryKey: ['topics', skillId],
    queryFn: async () => {
      if (!skillId) return [];
      const { data } = await apiClient.get(`/skills/${skillId}/topics`);
      return data;
    },
    enabled: !!skillId,
  });
}

export function useEnroll() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (topicId: number) => {
      const { data } = await apiClient.post(`/study/enroll/${topicId}`);
      return data;
    },
    onSuccess: () => {
      // Invalidate to refresh both the due list and the curriculum status
      queryClient.invalidateQueries({ queryKey: ['dueTopics'] });
      queryClient.invalidateQueries({ queryKey: ['topics'] });
    },
  });
}

export function useSubmitReview() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ topicId, grade }: { topicId: number; grade: number }) => {
      const { data } = await apiClient.post(`/study/reviews`, { topicId, grade });
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dueTopics'] });
    },
  });
}
