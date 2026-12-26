import { useQuery } from '@tanstack/react-query';
import type { LeaderboardTab } from '@memex/shared';
import { fetchLeaderboard } from './api';

export const leaderboardKeys = {
  all: ['leaderboard'] as const,
  tab: (tab: LeaderboardTab) => ['leaderboard', tab] as const,
};

export const useLeaderboard = (tab: LeaderboardTab) =>
  useQuery({ queryKey: leaderboardKeys.tab(tab), queryFn: () => fetchLeaderboard(tab) });
