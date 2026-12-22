import { useQuery } from '@tanstack/react-query';
import { fetchPortfolio } from './api';

export const portfolioKeys = { summary: ['portfolio'] as const };

export const usePortfolio = () =>
  useQuery({ queryKey: portfolioKeys.summary, queryFn: fetchPortfolio });
