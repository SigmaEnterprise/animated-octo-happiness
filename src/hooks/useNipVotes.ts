import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { UseQueryResult } from '@tanstack/react-query';
import { useNostr } from '@nostrify/react';
import type { NostrEvent } from '@/types/nostr';
import { useTrustedAssertions, THRESHOLD_RANK } from './useTrustedAssertions';

export interface NipVotesData {
  upVoters: string[];
  downVoters: string[];
  upCount: number; // count of voters with rating >= THRESHOLD_RANK
  downCount: number; // count of voters with rating >= THRESHOLD_RANK
  total: number; // total number of reaction events retrieved (after filtering deletions)
  upVoterWeights: number; // sum of ratings for upVoters
  downVoterWeights: number; // sum of ratings for downVoters
  score: number; // number of trusted voters (upCount + downCount)
}

export type NipVotesMap = Record<string, NipVotesData>;

// Options to control query behavior
export interface NipVoteOptions {
  // Number of IDs per filter chunk (#e, #a, #i)
  chunkSize?: number;
  // Number of concurrent relay query calls
  maxConcurrent?: number;
  // Abort timeout for each query call
  timeoutMs?: number;
  // React Query stale time
  staleTime?: number;
  // Legacy GitHub repo base URL for NIPs (used for k=url legacy kind-17)
  legacyRepoUrl?: string;
}

const DEFAULT_OPTIONS: Required<NipVoteOptions> = {
  chunkSize: 300,
  maxConcurrent: 4,
  timeoutMs: 10_000,
  staleTime: 30_000,
  legacyRepoUrl: 'https://github.com/nostr-protocol/nips/blob/master',
};

type ReactionsMap = Record<string, NostrEvent[]>;
const K7_KEY = ['nip-reactions-k7'];
const K17_KEY = ['nip-reactions-k17'];

function buildAddressRef(event: NostrEvent | undefined): string | null {
  if (!event) return null;
  if (event.kind < 30000) return null;
  const d = event.tags.find((t) => t[0] === 'd')?.[1] || '';
  if (!d) return null;
  return `${event.kind}:${event.pubkey}:${d}`;
}

function isHex64(s: string | undefined): boolean {
  return !!s && /^[0-9a-fA-F]{64}$/.test(s);
}

function defaultData(): NipVotesData {
  return {
    upVoters: [],
    downVoters: [],
    upCount: 0,
    downCount: 0,
    total: 0,
    upVoterWeights: 0,
    downVoterWeights: 0,
    score: 0,
  };
}

function chunk<T>(arr: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

type Filter = { kinds: number[]; limit?: number } & { [K in `#${string}`]?: string[] };

/**
 * Requests reaction (kind 17) events for one or more NIPs, calculates trust scores, and caches a map of weighted votes.
 *
 * Overloads:
 * - useNipVotes(target: NostrEvent | number | undefined, options?): UseQueryResult<NipVotesData>
 * - useNipVotes(targets: Array<NostrEvent | number>, options?): UseQueryResult<NipVotesMap>
 *
 * Targets:
 * - NostrEvent: must be addressable (kind >= 30000) and include a 'd' tag. Invalid single inputs throw.
 * - number: official NIP number (e.g., 1, 19). Legacy kind-17 URL mapping is supported for votes.
 *
 * Options (NipVoteOptions):
 * - chunkSize: number of IDs per filter chunk (default 300)
 * - maxConcurrent: concurrent relay query calls (default 4)
 * - timeoutMs: abort timeout per call in ms (default 10_000)
 * - staleTime: react-query staleTime in ms (default 30_000)
 * - legacyRepoUrl: base URL for legacy official NIP docs (default GitHub NIPs repo)
 *
 * Returns:
 * - For a single target: NipVotesData with up/down voters, counts, weights, total, and a weighted 'score'.
 * - For multiple targets: NipVotesMap keyed by event.id or 'nip:<number>'.
 *
 * Notes:
 * - Ratings are provided by useTrustedAssertions.
 * - Uses default values when data is not available.
 */
export function useNipVotes(target: NostrEvent | number | undefined, options?: NipVoteOptions): UseQueryResult<NipVotesData>;
export function useNipVotes(targets: Array<NostrEvent | number>, options?: NipVoteOptions): UseQueryResult<NipVotesMap>;
export function useNipVotes(targetOrTargets: NostrEvent | number | Array<NostrEvent | number> | undefined, options?: NipVoteOptions) {
  const { nostr } = useNostr();
  const queryClient = useQueryClient();
  const { getRating, loadRatings, providerPubkey, providerLoading } = useTrustedAssertions();

  const opts = { ...DEFAULT_OPTIONS, ...(options ?? {}) };

  const isArray = Array.isArray(targetOrTargets);
  const targets = (isArray ? (targetOrTargets as Array<NostrEvent | number>) : [targetOrTargets]).filter((t) => t !== undefined) as Array<NostrEvent | number>;

  // Normalize inputs
  const eventIds: string[] = [];
  const addresses: string[] = [];
  const nipNumbers: string[] = [];
  const singleInvalidError = (() => {
    if (targets.length !== 1) return null;
    const only = targets[0];
    if (typeof only === 'number') return null; // numbers always valid
    // event must be addressable
    if (only.kind < 30000) return new Error('Event must be addressable (kind >= 30000)');
    const d = only.tags.find((t) => t[0] === 'd')?.[1] || '';
    if (!d) return new Error('Missing d tag on event; only addressable events are accepted');
    return null;
  })();
  if (singleInvalidError) {
    // throw for single invalid input
    throw singleInvalidError;
  }

  for (const t of targets) {
    if (typeof t === 'number') {
      nipNumbers.push(String(t));
      continue;
    }
    // Skip invalid entries in batch mode
    if (t.kind < 30000) continue;
    const d = t.tags.find((tag) => tag[0] === 'd')?.[1] || '';
    if (!d) continue;
    addresses.push(`${t.kind}:${t.pubkey}:${d}`);
    if (isHex64(t.id)) eventIds.push(t.id);
  }

  // Compose stable target keys for queryKey and result mapping
  const targetKeys: string[] = [];
  for (const t of targets) {
    if (typeof t === 'number') targetKeys.push(`nip:${String(t)}`);
    else targetKeys.push(t.id);
  }
  targetKeys.sort();

  const queryKey = ['nip-votes', providerPubkey, opts.legacyRepoUrl, targetKeys.join(',')];

  return useQuery<NipVotesData | NipVotesMap>({
    queryKey,
    queryFn: async ({ signal }) => {
      if (targets.length === 0) {
        return isArray ? ({} as NipVotesMap) : defaultData();
      }

      // Build filters with chunking
      const filters: Filter[] = [];
      for (const ids of chunk(eventIds, opts.chunkSize)) {
        if (ids.length) filters.push({ kinds: [7], '#e': ids, limit: 1000 });
      }
      for (const addrs of chunk(addresses, opts.chunkSize)) {
        if (addrs.length) filters.push({ kinds: [7], '#a': addrs, limit: 1000 });
      }
      for (const addrs of chunk(addresses, opts.chunkSize)) {
        if (addrs.length) filters.push({ kinds: [17], '#k': ['nip'], '#i': addrs, limit: 1000 });
      }
      for (const nums of chunk(nipNumbers, opts.chunkSize)) {
        if (nums.length) filters.push({ kinds: [17], '#k': ['nip'], '#i': nums, limit: 1000 });
      }
      // Legacy kind-17 by URL for official NIPs
      if (nipNumbers.length > 0) {
        const urls = nipNumbers.map((n) => `${opts.legacyRepoUrl}/${n}.md`);
        for (const urlChunk of chunk(urls, opts.chunkSize)) {
          if (urlChunk.length) filters.push({ kinds: [17], '#k': ['url'], '#i': urlChunk, limit: 1000 });
        }
      }

      const abort = AbortSignal.any([signal, AbortSignal.timeout(opts.timeoutMs)]);

      // Run queries with limited concurrency
      const allReactions: NostrEvent[] = [];
      for (let i = 0; i < filters.length; i += opts.maxConcurrent) {
        const batch = filters.slice(i, i + opts.maxConcurrent);
        const results = await Promise.all(
          batch.map((f) => nostr.query([f], { signal: abort }))
        );
        for (const r of results) allReactions.push(...r);
      }

      // Dedupe reactions by id
      const seen = new Set<string>();
      let unique = allReactions.filter((r) => {
        if (seen.has(r.id)) return false;
        seen.add(r.id);
        return true;
      });

      // Filter deletions (kind 5) that reference reaction ids - chunked
      if (unique.length > 0) {
        const reactionIds = unique.map((r) => r.id);
        const delResults: NostrEvent[] = [];
        for (const ids of chunk(reactionIds, opts.chunkSize)) {
          const dels = await nostr.query([
            { kinds: [5], '#e': ids, limit: ids.length + 20 },
          ], { signal: abort });
          delResults.push(...dels);
        }
        const deletedIds = new Set<string>();
        for (const d of delResults) {
          for (const t of d.tags) if (t[0] === 'e' && t[1]) deletedIds.add(t[1]);
        }
        if (deletedIds.size) {
          unique = unique.filter((r) => !deletedIds.has(r.id));
        }
      }

      // Persist reactions in global caches
      if (unique.length > 0) {
        // kind-7 grouped by referenced event id ('e' tag) and address ('a' tag)
        const grouped7 = new Map<string, NostrEvent[]>();
        for (const r of unique) {
          if (r.kind !== 7) continue;
          const eTag = r.tags.find((t) => t[0] === 'e')?.[1];
          if (eTag) {
            const arr = grouped7.get(eTag) ?? [];
            arr.push(r);
            grouped7.set(eTag, arr);
          }
          const aTag = r.tags.find((t) => t[0] === 'a')?.[1];
          if (aTag) {
            const key = `a:${aTag}`;
            const arr = grouped7.get(key) ?? [];
            arr.push(r);
            grouped7.set(key, arr);
          }
        }
        if (grouped7.size) {
          queryClient.setQueryData<ReactionsMap>(K7_KEY, (prev) => {
            const base = prev ?? {};
            const out: ReactionsMap = { ...base };
            for (const [k, arr] of grouped7.entries()) {
              const existing = base[k] ?? [];
              const byId = new Map<string, NostrEvent>(existing.map((r) => [r.id, r]));
              for (const r of arr) byId.set(r.id, r);
              out[k] = Array.from(byId.values());
            }
            return out;
          });
        }

        // kind-17 grouped by 'i' value for k='nip' or URL -> normalized to nip:number
        const grouped17 = new Map<string, NostrEvent[]>();
        for (const r of unique) {
          if (r.kind !== 17) continue;
          const kTag = r.tags.find((t) => t[0] === 'k')?.[1];
          const iTag = r.tags.find((t) => t[0] === 'i')?.[1];
          if (!iTag) continue;
          let key: string | null = null;
          if (kTag === 'nip') {
            key = `nip:${iTag}`;
          } else if (kTag === 'url') {
            // Map URL to nip:number if it matches the legacy repo URL pattern
            const m = iTag.match(/\/(\d+)\.md$/);
            if (m) key = `nip:${m[1]}`;
          }
          if (!key) continue;
          const arr = grouped17.get(key) ?? [];
          arr.push(r);
          grouped17.set(key, arr);
        }
        if (grouped17.size) {
          queryClient.setQueryData<ReactionsMap>(K17_KEY, (prev) => {
            const base = prev ?? {};
            const out: ReactionsMap = { ...base };
            for (const [k, arr] of grouped17.entries()) {
              const existing = base[k] ?? [];
              const byId = new Map<string, NostrEvent>(existing.map((r) => [r.id, r]));
              for (const r of arr) byId.set(r.id, r);
              out[k] = Array.from(byId.values());
            }
            return out;
          });
        }
      }

      // Assemble reactions per target and compute results
      const k7Map = (queryClient.getQueryData(K7_KEY) as ReactionsMap | undefined) ?? {};
      const k17Map = (queryClient.getQueryData(K17_KEY) as ReactionsMap | undefined) ?? {};

      // Prepare per-target pubkey maps, totals, and seen reaction ids (to dedupe across sources)
      const resultTemp = new Map<string, { up: Set<string>; down: Set<string>; total: number; seenIds: Set<string> }>();
      const allVoters = new Set<string>();

      const addReactionsForKey = (key: string, reactions: NostrEvent[]) => {
        if (!reactions || reactions.length === 0) return;
        const entry = resultTemp.get(key) ?? { up: new Set<string>(), down: new Set<string>(), total: 0, seenIds: new Set<string>() };
        // Deduplicate by reaction id across calls
        const uniqueReactions = reactions.filter((r) => {
          if (entry.seenIds.has(r.id)) return false;
          entry.seenIds.add(r.id);
          return true;
        });
        entry.total += uniqueReactions.length;
        // last-vote-wins per pubkey
        const byPub = new Map<string, NostrEvent>();
        for (const r of [...uniqueReactions].sort((a, b) => a.created_at - b.created_at)) {
          byPub.set(r.pubkey, r);
        }
        for (const [pk, ev] of byPub.entries()) {
          const c = (ev.content ?? '').trim();
          if (c === '-' ) {
            entry.down.add(pk);
            entry.up.delete(pk);
          } else if (c === '+' || c === '') {
            entry.up.add(pk);
            entry.down.delete(pk);
          }
          allVoters.add(pk);
        }
        resultTemp.set(key, entry);
      };

      // Collect reactions for each target key
      for (const t of targets) {
        if (typeof t === 'number') {
          const key = `nip:${String(t)}`;
          const list17 = k17Map[key] ?? [];
          addReactionsForKey(key, list17.filter((r) => r.kind === 17));
        } else {
          const eKey = t.id;
          const aRef = buildAddressRef(t);
          const list7e = (k7Map[eKey] ?? []).filter((r) => r.kind === 7);
          addReactionsForKey(eKey, list7e);
          if (aRef) {
            const kKey = `nip:${aRef}`;
            const list17 = (k17Map[kKey] ?? []).filter((r) => r.kind === 17);
            addReactionsForKey(eKey, list17);
            // Include legacy kind-7 reactions that reference this address via '#a'
            const list7a = (k7Map[`a:${aRef}`] ?? []).filter((r) => r.kind === 7);
            addReactionsForKey(eKey, list7a);
            // Also some kind-7 legacy may be under #a caches keyed by event id - already merged in K7 under eid.
          }
        }
      }

      // Ensure ratings are loaded once
      await loadRatings(Array.from(allVoters), { signal });

      // Build final results
      const toData = (entry: { up: Set<string>; down: Set<string>; total: number }): NipVotesData => {
        const upVoters = Array.from(entry.up);
        const downVoters = Array.from(entry.down);
        let upVoterWeights = 0;
        let downVoterWeights = 0;
        let upCount = 0;
        let downCount = 0;
        for (const pk of upVoters) {
          const w = getRating(pk);
          upVoterWeights += w;
          if (w >= THRESHOLD_RANK) upCount += 1;
        }
        for (const pk of downVoters) {
          const w = getRating(pk);
          downVoterWeights += w;
          if (w >= THRESHOLD_RANK) downCount += 1;
        }
        // const upAvg = upVoters.length ? upVoterWeights / upVoters.length : 0;
        // const downAvg = downVoters.length ? downVoterWeights / downVoters.length : 0;
        const score = upCount + downCount;

        return { upVoters, downVoters, upCount, downCount, total: entry.total, upVoterWeights, downVoterWeights, score };
      };

      if (!isArray) {
        const key = targetKeys[0];
        const entry = resultTemp.get(key);
        return entry ? toData(entry) : defaultData();
      }

      const out: NipVotesMap = {};
      for (const key of targetKeys) {
        const entry = resultTemp.get(key);
        if (entry) out[key] = toData(entry);
      }
      return out;
    },
    // Avoid initial flicker: wait until TA provider is resolved so ratings can be loaded
    // Still allow running when no provider exists (will yield zeros), UI can decide how to display
    enabled: targets.length > 0 && !providerLoading,
    staleTime: opts.staleTime,
  });
}

