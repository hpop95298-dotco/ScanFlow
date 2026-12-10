import { useQuery } from '@tanstack/react-query';
import { fetchLiveness, fetchReadiness } from './api';

/** Live readiness of API + database. The only real operational data the backend exposes today. */
export function useReadiness(options: { refetchInterval?: number } = {}) {
  return useQuery({
    queryKey: ['health', 'ready'],
    queryFn: ({ signal }) => fetchReadiness(signal),
    retry: false,
    refetchInterval: options.refetchInterval,
  });
}

export function useLiveness(options: { refetchInterval?: number } = {}) {
  return useQuery({
    queryKey: ['health', 'live'],
    queryFn: ({ signal }) => fetchLiveness(signal),
    retry: false,
    refetchInterval: options.refetchInterval,
  });
}
