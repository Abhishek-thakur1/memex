import { useQuery } from '@tanstack/react-query';
import { fetchActivity } from './api';

export const activityKeys = { all: ['activity'] as const };

export const useActivity = () => useQuery({ queryKey: activityKeys.all, queryFn: fetchActivity });
