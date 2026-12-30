import type { Me } from '@memex/shared';

// Coins are rounded in SQL. The number is only for showing.
export const USER_COLUMNS = 'id, username, avatar_color, round(coins, 2)::float8 as coins';

export type UserRow = {
  id: string;
  username: string | null;
  avatar_color: Me['avatarColor'];
  coins: number;
};

export const toUser = (row: UserRow): Me => ({
  id: row.id,
  username: row.username,
  avatarColor: row.avatar_color,
  coins: row.coins,
});
