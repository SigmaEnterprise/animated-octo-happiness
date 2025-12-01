import { useNostr } from '@nostrify/react';
import { useQuery } from '@tanstack/react-query';

export function useRecentCustomNips() {
  const { nostr } = useNostr();

  return useQuery({
    queryKey: ['recent-custom-nips'],
    queryFn: async ({ signal }) => {
      const events = await nostr.query(
        [{
          kinds: [30817],
          // TODO : instead of an arbitrary limit, 
          // we should use a WoT filter to only get reliable NIP proposals
          // as well as pagination to help navigate long lists.
          limit: 100,
        }],
        { signal: AbortSignal.any([signal, AbortSignal.timeout(5000)]) }
      );

      return events.sort((a, b) => b.created_at - a.created_at);
    },
  });
}