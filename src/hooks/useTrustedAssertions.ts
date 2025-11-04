import { useCallback, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { NPool, NRelay1, type NostrEvent, type NostrFilter } from '@nostrify/nostrify';
import { useTrustedProvider } from './useTrustedProvider';

export const THRESHOLD_RANK = 0.1;
export const DEFAULT_RANK = 0;

function isHex64(s: string | undefined): boolean {
  return !!s && /^[0-9a-fA-F]{64}$/.test(s);
}

function normalizeRank(value: string | undefined): number | null {
  if (!value) return null;
  const n = parseFloat(value);
  if (isNaN(n)) return null;
  if (n > 1) return Math.min(1, Math.max(0, n / 100));
  if (n >= 0 && n <= 1) return n;
  return null;
}

export type TrustedRatings = Record<string, number>;

export function useTrustedAssertions() {
  const { data: provider, isLoading: providerLoading } = useTrustedProvider();
  const queryClient = useQueryClient();

  const ratingsKey = useMemo(() => ['trusted-assertions', provider?.providerPubkey ?? 'none'] as const, [provider?.providerPubkey]);

  // Persist and expose all previously retrieved ratings for the current provider
  const ratingsQuery = useQuery<TrustedRatings>({
    queryKey: ratingsKey,
    queryFn: async () => {
      // Initialize from cache or empty
      const cached = queryClient.getQueryData(ratingsKey) as TrustedRatings | undefined;
      return cached ?? {};
    },
    staleTime: Infinity,
  });

  // Query helper that targets ONLY a single relay
  async function queryAtRelay(relayUrl: string, filters: NostrFilter[], opts: { signal: AbortSignal }): Promise<NostrEvent[]> {
    const pool = new NPool({
      open(url: string) { return new NRelay1(url); },
      reqRouter(fs) { return new Map([[relayUrl, fs]]); },
      eventRouter() { return [relayUrl]; },
    });
    return pool.query(filters, opts);
  }

  const loadRatings = useCallback(
    async (pubkeys: string[], opts?: { signal?: AbortSignal }) => {
      if (!provider?.providerPubkey) {
        console.debug('[TA] loadRatings: no providerPubkey, skipping');
        return; // No provider => nothing to load
      }
      if (!provider.relay) {
        console.debug('[TA] loadRatings: provider relay unknown; skipping 30382 per policy');
        return;
      }
      const unique = Array.from(new Set(pubkeys.filter(isHex64)));
      if (unique.length === 0) return;

      const existing = (queryClient.getQueryData(ratingsKey) ?? {}) as TrustedRatings;
      const missing = unique.filter((pk) => existing[pk] === undefined);
      if (missing.length === 0) return;
      console.debug('[TA] loadRatings: fetching', missing.length, 'pubkeys from provider', provider.providerPubkey);

      const signal = opts?.signal ?? AbortSignal.timeout(7000);
      const author = provider.providerPubkey;
      const base = { kinds: [30382], authors: [author] };
      const eventsD = await queryAtRelay(provider.relay, [
        { ...base, '#d': missing, limit: missing.length + 10 },
      ], { signal });
      const eventsP = await queryAtRelay(provider.relay, [
        { ...base, '#p': missing, limit: missing.length + 10 },
      ], { signal });
      const events = [...eventsD, ...eventsP];
      console.debug('[TA] loadRatings: received events', events.length, 'from relays');

      const updates: TrustedRatings = {};
      for (const ev of events) {
        const dTag = ev.tags.find(([n]) => n === 'd')?.[1];
        const pTag = ev.tags.find(([n]) => n === 'p')?.[1];
        const rankTag = ev.tags.find(([n]) => n === 'rank')?.[1];
        const w = normalizeRank(rankTag);
        const subject = isHex64(dTag) ? dTag : isHex64(pTag) ? pTag : null;
        if (subject && w !== null) updates[subject] = w;
      }

      if (Object.keys(updates).length > 0) {
        console.debug('[TA] loadRatings: applying updates for', Object.keys(updates).length, 'pubkeys');
        queryClient.setQueryData<TrustedRatings>(ratingsKey, (prev) => ({ ...(prev ?? {}), ...updates }));
      }
    },
    [provider?.providerPubkey, provider?.relay, queryClient, ratingsKey],
  );

  const getRating = useCallback(
    (pubkey: string): number => {
      const map = (queryClient.getQueryData(ratingsKey) ?? {}) as TrustedRatings;
      const v = map[pubkey];
      if (v === undefined) {
        // Avoid noisy logs before the provider has finished loading
        if (!providerLoading) {
          console.log('No rank found, using DEFAULT_RANK for', pubkey);
        }
      }
      return typeof v === 'number' ? v : DEFAULT_RANK;
    },
    [queryClient, ratingsKey, providerLoading],
  );

  return {
    ratings: (ratingsQuery.data ?? {}) as TrustedRatings,
    getRating,
    loadRatings,
    providerPubkey: provider?.providerPubkey ?? null,
    providerLoading,
    THRESHOLD_RANK,
    DEFAULT_RANK,
  };
}
