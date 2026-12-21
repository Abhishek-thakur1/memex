import type { Meme, MarketTab } from './types';
// import { api } from '@/src/lib/apiClient';

// Mock until the backend is up. Replace the body with:
//   return api<Meme[]>(`/memes?tab=${tab}`);
const MOCK: Meme[] = [
  {
    id: '1',
    caption: 'Nifty red, me green (in the face)',
    creatorName: 'chai_trader',
    imageUrl: null,
    price: 24.18,
    change24h: 38.2,
    spark: [11, 12, 12.5, 15, 17, 21, 24.18],
  },
  {
    id: '2',
    caption: 'Placement season vs my CGPA',
    creatorName: 'hostel_wifi',
    imageUrl: null,
    price: 18.4,
    change24h: 21.7,
    spark: [12, 13, 12.8, 15.5, 16, 17.4, 18.4],
  },
  {
    id: '3',
    caption: 'No-ball in the last over again',
    creatorName: 'cover_drive',
    imageUrl: null,
    price: 15.92,
    change24h: 12.4,
    spark: [13, 12.8, 14, 14, 15, 15.4, 15.92],
  },
  {
    id: '4',
    caption: 'Chai over coffee, no debate',
    creatorName: 'filter_kaapi',
    imageUrl: null,
    price: 10.84,
    change24h: 2.1,
    spark: [10.6, 10.5, 10.7, 10.6, 10.7, 10.8, 10.84],
  },
  {
    id: '5',
    caption: 'Monday standup energy',
    creatorName: 'deploy_friday',
    imageUrl: null,
    price: 11.05,
    change24h: -6.3,
    spark: [11.8, 11.7, 11.8, 11.5, 11.3, 11.1, 11.05],
  },
  {
    id: '6',
    caption: 'Intern pushed straight to main',
    creatorName: 'git_blame',
    imageUrl: null,
    price: 12.3,
    change24h: -14.8,
    spark: [14.4, 14.1, 13.9, 13.3, 12.9, 12.5, 12.3],
  },
];

export async function fetchMemes(tab: MarketTab): Promise<Meme[]> {
  await new Promise((r) => setTimeout(r, 300));
  const list = [...MOCK];
  if (tab === 'gainers') return list.sort((a, b) => b.change24h - a.change24h);
  if (tab === 'losers') return list.sort((a, b) => a.change24h - b.change24h);
  return list;
}

export async function fetchMeme(id: string): Promise<Meme> {
  const m = MOCK.find((x) => x.id === id);
  if (!m) throw new Error('Meme not found');
  return m;
}
