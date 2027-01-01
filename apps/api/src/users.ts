import type { Me } from '@memex/shared';

export const USER_COLUMNS = 'id, username, avatar_color, coins';

export type UserRow = {
  id: string;
  username: string | null;
  avatar_color: Me['avatarColor'];
  /** In units of 1/1000 coin. */
  coins: number;
};

export const toUser = (row: UserRow): Me => ({
  id: row.id,
  username: row.username,
  avatarColor: row.avatar_color,
  coins: row.coins,
});
