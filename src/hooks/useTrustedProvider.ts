import { useQuery } from '@tanstack/react-query';
import { useNostr } from '@nostrify/react';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { nip19 } from 'nostr-tools';
import type { NostrEvent, NostrFilter } from '@nostrify/nostrify';
export interface TrustedProvider {
  providerPubkey: string | null;
  relay: string | null;
}

// use Derek Ross npub for testing
const APP_DEMO_NPUB =
'npub18ams6ewn5aj2n3wt2qawzglx9mr4nzksxhvrdc4gzrecw7n5tvjqctp424';

// Use SoapBox npub once default TA provider is set and scores available
const APP_OWNER_NPUB = 'npub10qdp2fc9ta6vraczxrcs8prqnv69fru2k6s2dj48gqjcylulmtjsg9arpj';

function decodeNpubToHex(npub: string): string | null {
  try {
    const d = nip19.decode(npub);
    if (d.type === 'npub') return d.data as string;
    return null;
  } catch {
    return null;
  }
}

function parseProviderFrom10040(event: NostrEvent): TrustedProvider | null {
  // Expect tags like ["30382:rank", "<provider-pubkey>", "<relayUrl?>"]
  const mapping = event.tags.find(([name]) => name === '30382:rank');
  if (!mapping) return null;
  const providerPubkey = mapping[1] || null;
  const relay = mapping[2] || null;
  if (!providerPubkey) return null;
  return { providerPubkey, relay };
}

interface NostrLike {
  query: (filters: NostrFilter[], opts: { signal: AbortSignal }) => Promise<NostrEvent[]>;
}

async function fetchLatestTrustedProvider(
  nostr: NostrLike,
  authorHex: string,
  signal: AbortSignal,
): Promise<TrustedProvider | null> {
  const events: NostrEvent[] = await nostr.query(
    [
      {
        kinds: [10040],
        authors: [authorHex],
        limit: 5,
      },
    ],
    { signal },
  );
  const latest = events.sort((a, b) => b.created_at - a.created_at)[0];
  return latest ? parseProviderFrom10040(latest) : null;
}

export function useTrustedProvider() {
  const { nostr } = useNostr();
  const { user } = useCurrentUser();

  return useQuery<TrustedProvider>({
    queryKey: ['trusted-provider', user?.pubkey],
    queryFn: async (c) => {
      const signal = AbortSignal.any([c.signal, AbortSignal.timeout(7000)]);

      // 1) Try user's own preference (kind 10040 authored by user)
      if (user?.pubkey) {
        const fromUser = await fetchLatestTrustedProvider(nostr, user.pubkey, signal);
        if (fromUser) {
          console.log('Using user TA preferences', fromUser);
          return fromUser;
        } else {
          console.log('No TA preferences found for user', user.pubkey);
        }
      }

      // 2) Try app's default preference
      const appHex = decodeNpubToHex(APP_OWNER_NPUB);
      if (appHex) {
        const fromApp = await fetchLatestTrustedProvider(nostr, appHex, signal);
        if (fromApp) {
          console.log('Using app TA preferences', fromApp);
          return fromApp;
        } else {
          console.log('No TA preferences found for app', APP_OWNER_NPUB);
        }
      }

      // 3) Fallback to app owner's published preference
      const ownerHex = decodeNpubToHex(APP_DEMO_NPUB);
      if (ownerHex) {
        const fromOwner = await fetchLatestTrustedProvider(nostr, ownerHex, signal);
        if (fromOwner) {
          console.log('Using app owner TA preferences', fromOwner);
          return fromOwner;
        } else {
          console.log('No TA preferences found for app owner :', APP_DEMO_NPUB);
        }
      }

      // 4) No mapping found
      return { providerPubkey: null, relay: null };
    },
    staleTime: 60_000,
  });
}
