import { useQuery } from '@tanstack/react-query';
import { NPool, NRelay1, type NostrFilter, type NostrEvent } from '@nostrify/nostrify';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { nip19 } from 'nostr-tools';
import { useAppConfig } from '@/components/AppProvider';
export interface TrustedProvider {
  providerPubkey: string | null;
  relay: string | null;
}

function persistTaRelay(relay: string | null) {
  try {
    if (relay) localStorage.setItem('nostr:ta-relay', relay);
    else localStorage.removeItem('nostr:ta-relay');
  } catch {
    // ignore if localStorage unavailable
  }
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

function toHexPubkey(s: string | undefined): string | null {
  if (!s) return null;
  // hex64
  if (/^[0-9a-fA-F]{64}$/.test(s)) return s.toLowerCase();
  // try npub
  try {
    const d = nip19.decode(s);
    if (d.type === 'npub') return (d.data as string) ?? null;
  } catch {
    // ignore
    void 0;
  }
  return null;
}

function normalizeRelayUrl(u: string | null | undefined): string | null {
  if (!u) return null;
  const s = u.trim();
  if (!/^wss?:\/\//i.test(s)) return null;
  return s.replace(/^WS/i, 'ws').replace(/^WSS/i, 'wss');
}

function parseProviderFrom10040(event: NostrEvent): TrustedProvider | null {
  // Prefer explicit mapping tags: e.g., ["30382:rank", "<provider>", "<relay?>"] or ["30382", "<provider>", "<relay?>"]
  const mappingTag = event.tags.find(([name]) => {
    const n = (name || '').toLowerCase();
    return n === '30382:rank' || n === '30382' || n === 'ta:rank' || n === 'ta' || n === 'trusted-assertions';
  });
  if (mappingTag) {
    const providerHex = toHexPubkey(mappingTag[1]);
    const relayUrl = normalizeRelayUrl(mappingTag[2]);
    if (providerHex) return { providerPubkey: providerHex, relay: relayUrl };
  }
  // Fallback: use first 'p' tag as provider and 'r'/'relay' tag for relay
  const pTag = event.tags.find(([n]) => n === 'p')?.[1];
  const providerHex = toHexPubkey(pTag);
  const rTag = event.tags.find(([n]) => n === 'r' || n === 'relay')?.[1] || null;
  const relayUrl = normalizeRelayUrl(rTag);
  if (providerHex) return { providerPubkey: providerHex, relay: relayUrl };
  return null;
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
  // Use ONLY the most recently published TA provider preferences
  const latest = events.sort((a, b) => b.created_at - a.created_at)[0];
  return latest ? parseProviderFrom10040(latest) : null;
}

export function useTrustedProvider() {
  const { user } = useCurrentUser();
  const { availableRelays, config } = useAppConfig();

  return useQuery<TrustedProvider>({
    queryKey: ['trusted-provider', user?.pubkey],
    queryFn: async (c) => {
      const signal = AbortSignal.any([c.signal, AbortSignal.timeout(7000)]);
      // 0) Manual override via localStorage
      try {
        const raw = localStorage.getItem('nostr:ta-provider');
        if (raw) {
          const obj = JSON.parse(raw);
          const providerHex = toHexPubkey(obj.providerPubkey ?? obj.provider ?? obj.npub);
          const relay = normalizeRelayUrl(obj.relay ?? obj.relayUrl);
          if (providerHex) {
            const out = { providerPubkey: providerHex, relay: relay ?? null };
            console.log('Using TA override', out);
            persistTaRelay(out.relay);
            return out;
          }
        }
      } catch {
        // ignore
        void 0;
      }
      // Build an ephemeral pool that broadcasts 10040 queries to discovery relays
      const discoverySet = new Set<string>([config.relayUrl, ...availableRelays.map((r) => r.url)]);
      try {
        const extra = localStorage.getItem('nostr:ta-discovery-relays');
        if (extra) for (const raw of extra.split(/[\s,]+/)) if (raw) discoverySet.add(raw);
      } catch {
        // ignore
        void 0;
      }
      const discoveryRelays = Array.from(discoverySet);
      const broadcastPool = new NPool({
        open(url: string) { return new NRelay1(url); },
        reqRouter(filters: NostrFilter[]) {
          return new Map(discoveryRelays.map((url) => [url, filters]));
        },
        eventRouter() { return discoveryRelays; },
      });

      // 1) Try user's own preference (kind 10040 authored by user)
      if (user?.pubkey) {
        const fromUser = await fetchLatestTrustedProvider(broadcastPool, user.pubkey, signal);
        if (fromUser) {
          console.log('Using user TA preferences', fromUser);
          persistTaRelay(fromUser.relay ?? null);
          return fromUser;
        } else {
          console.log('No TA preferences found for user', user.pubkey);
        }
      }

      // 2) Try app's default preference
      const appHex = decodeNpubToHex(APP_OWNER_NPUB);
      if (appHex) {
        const fromApp = await fetchLatestTrustedProvider(broadcastPool, appHex, signal);
        if (fromApp) {
          console.log('Using app TA preferences', fromApp);
          persistTaRelay(fromApp.relay ?? null);
          return fromApp;
        } else {
          console.log('No TA preferences found for app', APP_OWNER_NPUB);
        }
      }

      // 3) Fallback to app owner's published preference
      const ownerHex = decodeNpubToHex(APP_DEMO_NPUB);
      if (ownerHex) {
        const fromOwner = await fetchLatestTrustedProvider(broadcastPool, ownerHex, signal);
        if (fromOwner) {
          console.log('Using app owner TA preferences', fromOwner);
          persistTaRelay(fromOwner.relay ?? null);
          return fromOwner;
        } else {
          console.log('No TA preferences found for app owner :', APP_DEMO_NPUB);
        }
      }

      // 4) No mapping found
      persistTaRelay(null);
      return { providerPubkey: null, relay: null };
    },
    staleTime: 60_000,
  });
}
