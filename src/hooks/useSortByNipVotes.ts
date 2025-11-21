import { useMemo } from 'react';
import { useAppConfig } from '@/components/AppProvider';
import type { NostrEvent } from '@/types/nostr';
import { useNipVotes, NipVotesMap } from './useNipVotes';

export interface useSortByNipVotesOptions<T> {
  items: T[] | undefined;
  getCustomEvent: (item: T) => NostrEvent | undefined;
  /** If true, keep non-custom items at the beginning and only sort custom items */
  groupOfficialFirst?: boolean;
}

/**
 * Centralized sorting by trusted votes (weighted) controlled by app config switch.
 * - Computes vote scores via useNipVotes for all custom events present in `items`.
 * - When enabled, sorts custom items by score (desc). Optionally keeps non-custom
 *   items at the start (e.g., official NIPs first on Kind pages).
 */
export function useSortByNipVotes<T>({ items, getCustomEvent, groupOfficialFirst = false }: useSortByNipVotesOptions<T>) {
  const { config } = useAppConfig();

  const customEvents = useMemo(() => {
    return (items ?? []).map(getCustomEvent).filter((e): e is NostrEvent => !!e);
  }, [items, getCustomEvent]);

  const votesQuery = useNipVotes(customEvents);

  const sorted = useMemo(() => {
    if (!items) return items;
    if (!config.sortByWeightedVotes) return items;
    const map = votesQuery.data as NipVotesMap | undefined;
    if (!map) return items;

    if (groupOfficialFirst) {
      const official: T[] = [];
      const customs: T[] = [];
      for (const it of items) {
        const ev = getCustomEvent(it);
        if (ev) customs.push(it);
        else official.push(it);
      }
      customs.sort((a, b) => {
        const ea = getCustomEvent(a)!;
        const eb = getCustomEvent(b)!;
        const sa = map[ea.id]?.score ?? 0;
        const sb = map[eb.id]?.score ?? 0;
        return sb - sa;
      });
      return [...official, ...customs];
    }

    const copy = [...items];
    copy.sort((a, b) => {
      const ea = getCustomEvent(a);
      const eb = getCustomEvent(b);
      const sa = ea ? (map[ea.id]?.score ?? 0) : 0;
      const sb = eb ? (map[eb.id]?.score ?? 0) : 0;
      return sb - sa;
    });
    return copy;
  }, [items, config.sortByWeightedVotes, votesQuery.data, groupOfficialFirst, getCustomEvent]);

  return { sorted, votesQuery };
}
