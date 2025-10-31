import { useCallback, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNostr } from '@nostrify/react';
import { useTrustedProvider } from './useTrustedProvider';

export const THRESHOLD_RANK = 0.1;
export const DEFAULT_RANK = 0.1;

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
  const { nostr } = useNostr();
  const { data: provider } = useTrustedProvider();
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

  const loadRatings = useCallback(
    async (pubkeys: string[], opts?: { signal?: AbortSignal }) => {
      if (!provider?.providerPubkey) return; // No provider => nothing to load
      const unique = Array.from(new Set(pubkeys.filter(isHex64)));
      if (unique.length === 0) return;

      const existing = (ratingsQuery.data ?? {}) as TrustedRatings;
      const missing = unique.filter((pk) => existing[pk] === undefined);
      if (missing.length === 0) return;

      const signal = opts?.signal ?? AbortSignal.timeout(7000);
      const events = await nostr.query(
        [
          {
            kinds: [30382],
            authors: [provider.providerPubkey],
            '#d': missing,
            limit: missing.length + 10,
          },
        ],
        { signal },
      );

      const updates: TrustedRatings = {};
      for (const ev of events) {
        const dTag = ev.tags.find(([n]) => n === 'd')?.[1];
        const rankTag = ev.tags.find(([n]) => n === 'rank')?.[1];
        const w = normalizeRank(rankTag);
        if (dTag && w !== null) updates[dTag] = w;
      }

      if (Object.keys(updates).length > 0) {
        queryClient.setQueryData<TrustedRatings>(ratingsKey, (prev) => ({ ...(prev ?? {}), ...updates }));
      }
    },
    [nostr, provider?.providerPubkey, queryClient, ratingsKey, ratingsQuery.data],
  );

  const getRating = useCallback(
    (pubkey: string): number => {
      const map = (ratingsQuery.data ?? {}) as TrustedRatings;
      const v = map[pubkey];
      if(v === undefined){
        console.log('No rank found, using DEFAULT_RANK for', pubkey);
      }
      return typeof v === 'number' ? v : DEFAULT_RANK;
    },
    [ratingsQuery.data],
  );

  return {
    ratings: (ratingsQuery.data ?? {}) as TrustedRatings,
    getRating,
    loadRatings,
    providerPubkey: provider?.providerPubkey ?? null,
    THRESHOLD_RANK,
    DEFAULT_RANK,
  };
}
