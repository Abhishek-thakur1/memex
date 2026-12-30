import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { updateMe } from '@/features/auth/api';
import { saveUser } from '@/features/auth/session';
import { fetchProfile } from './api';

export const profileKeys = { me: ['profile'] as const };

export const useProfile = () => useQuery({ queryKey: profileKeys.me, queryFn: fetchProfile });

export function useUpdateProfile() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: updateMe,
    onSuccess: async (user) => {
      await saveUser(user);
      // The name is on your memes and the leaderboard as well.
      void client.invalidateQueries();
    },
  });
}
