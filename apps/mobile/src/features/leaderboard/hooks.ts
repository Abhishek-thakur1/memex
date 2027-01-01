import { useQuery } from '@tanstack/react-query';
import type { LeaderboardPeriod } from '@memex/shared';
import { fetchLeaderboard } from './api';

export const leaderboardKeys = {
  all: ['leaderboard'] as const,
  period: (period: LeaderboardPeriod) => ['leaderboard', period] as const,
};

export const useLeaderboard = (period: LeaderboardPeriod) =>
  useQuery({
    queryKey: leaderboardKeys.period(period),
    queryFn: () => fetchLeaderboard(period),
  });
