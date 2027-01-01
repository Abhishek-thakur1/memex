import { Ranking, type LeaderboardPeriod } from '@memex/shared';
import { api } from '@/lib/apiClient';

export const fetchLeaderboard = async (period: LeaderboardPeriod) =>
  Ranking.parse(await api<unknown>(`/leaderboard?period=${period}`));
