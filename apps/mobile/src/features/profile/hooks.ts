import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { saveUser } from '@/features/auth/session';
import { fetchProfile, updateProfile } from './api';

export const profileKeys = { me: ['profile'] as const };

export const useProfile = () => useQuery({ queryKey: profileKeys.me, queryFn: fetchProfile });

export function useUpdateProfile() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: updateProfile,
    onSuccess: async (user) => {
      await saveUser(user);
      // The name is on your memes and the leaderboard as well.
      void client.invalidateQueries();
    },
  });
}
