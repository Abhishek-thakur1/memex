import { useQuery } from '@tanstack/react-query';
import { fetchHealth } from './api';

export const healthKeys = { all: ['health'] as const };

/** Rechecks every 30 s so you can watch the phone reach (or lose) the API. */
export const useHealth = () =>
  useQuery({
    queryKey: healthKeys.all,
    queryFn: fetchHealth,
    refetchInterval: 30_000,
    retry: false,
  });
