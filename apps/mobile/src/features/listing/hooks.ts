import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ListingRequest } from '@memex/shared';
import { createListing, fetchAllowance, fetchListing, uploadImage } from './api';
import { pickImage } from './image';

export const listingKeys = {
  allowance: ['listing-allowance'] as const,
  one: (id: string) => ['listing', id] as const,
};

export const useAllowance = () =>
  useQuery({ queryKey: listingKeys.allowance, queryFn: fetchAllowance });

export const usePickImage = () => useMutation({ mutationFn: pickImage });

/** Uploads the picture, then asks for the listing. */
export function useCreateListing() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({ uri, ...rest }: Omit<ListingRequest, 'imageKey'> & { uri: string }) =>
      createListing({ ...rest, imageKey: await uploadImage(uri) }),
    onSuccess: () => client.invalidateQueries({ queryKey: listingKeys.allowance }),
  });
}

/** Asks again every second until the check has an answer. */
export function useListing(id: string) {
  const client = useQueryClient();
  return useQuery({
    queryKey: listingKeys.one(id),
    queryFn: async () => {
      const listing = await fetchListing(id);
      if (listing.status === 'listed') {
        void client.invalidateQueries({ queryKey: ['memes'] });
        void client.invalidateQueries({ queryKey: ['feed'] });
        void client.invalidateQueries({ queryKey: ['activity'] });
      }
      return listing;
    },
    refetchInterval: (query) => (query.state.data?.status === 'checking' ? 1000 : false),
  });
}
