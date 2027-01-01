import { useQuery } from '@tanstack/react-query';
import { usePollInterval } from '@/lib/focus';
import { fetchPortfolio } from './api';

export const portfolioKeys = { summary: ['portfolio'] as const };

/** `poll` asks again every 5 seconds while the screen is open. */
export function usePortfolio({ poll = false } = {}) {
  const interval = usePollInterval();
  return useQuery({
    queryKey: portfolioKeys.summary,
    queryFn: fetchPortfolio,
    refetchInterval: poll && interval,
  });
}
