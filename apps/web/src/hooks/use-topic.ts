import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../lib/api-client';

export function useTopic(topicId: number) {
  return useQuery({
    queryKey: ['topic', topicId],
    queryFn: async () => {
      const { data } = await apiClient.get(`/topics/${topicId}`);
      return data;
    },
    enabled: !!topicId,
  });
}
