export type MarketTab = 'trending' | 'new' | 'gainers' | 'losers';

export type Meme = {
  id: string;
  caption: string;
  creatorName: string;
  imageUrl: string | null;
  price: number;
  change24h: number; // percent
  spark: number[]; // recent prices, oldest first
};
