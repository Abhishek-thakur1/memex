import { MyPortfolio } from '@memex/shared';
import { api } from '@/lib/apiClient';

export const fetchPortfolio = async () => MyPortfolio.parse(await api<unknown>('/me/portfolio'));
