import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNostrPublish } from './useNostrPublish';
import { useCurrentUser } from './useCurrentUser';
import type { NostrEvent } from '@/types/nostr';
import { nip19 } from 'nostr-tools';

interface VoteOnNipParams {
  event?: NostrEvent; // native nostr event (custom NIP)
  nipNumber?: string; // official NIP number for non-native reactions (NIP-25/NIP-73)
  vote: '+' | '-';
}

export function useVoteOnNip() {
  const { mutateAsync: publishEvent } = useNostrPublish();
  const { user } = useCurrentUser();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ event, nipNumber, vote }: VoteOnNipParams) => {
      if (!user) {
        throw new Error('User must be logged in to vote');
      }

      if (!event && !nipNumber) {
        throw new Error('Missing event or nipNumber for vote');
      }

      // Always publish kind 17 reactions using NIP-73 (k/i) tags
      // - For official NIPs: i = <NIP number>, URL hint https://nostrhub.io/<NIP number>
      // - For custom NIPs (nostr events): i = "<kind>:<pubkey>:<d>", URL hint https://nostrhub.io/<naddr>
      const tags: string[][] = [['k', 'nip']];

      if (event) {
        if (event.kind < 30000) {
          throw new Error('Event must be addressable (kind >= 30000 with d tag) to vote as a NIP');
        }
        const dTag = event.tags.find(tag => tag[0] === 'd')?.[1] || '';
        if (!dTag) {
          throw new Error('Missing d tag on event; cannot construct NIP address reference');
        }
        const naddr = nip19.naddrEncode({ kind: event.kind, pubkey: event.pubkey, identifier: dTag });
        const url = `https://nostrhub.io/${naddr}`;
        tags.push(['i', `${event.kind}:${event.pubkey}:${dTag}`, url]);
        return await publishEvent({ kind: 17, content: vote, tags });
      }

      // Official NIP by number
      const url = `https://nostrhub.io/${nipNumber}`;
      tags.push(['i', nipNumber as string, url]);
      return await publishEvent({ kind: 17, content: vote, tags });
    },
    onSuccess: () => {
      // Invalidate unified nip vote data (single and batch use same key prefix)
      queryClient.invalidateQueries({ queryKey: ['nip-votes'] });
    },
  });
}

