import { useQuery } from '@tanstack/react-query';
import { useNostr } from '@nostrify/react';
import type { NostrEvent } from '@nostrify/nostrify';

/**
 * Validates a NIP-34 repository announcement event
 */
function validateRepositoryEvent(event: NostrEvent): boolean {
  // Check if it's a repository announcement kind
  if (event.kind !== 30617) return false;

  // Check for required 'd' tag
  const d = event.tags.find(([name]) => name === 'd')?.[1];
  if (!d) return false;

  // Check for required 'name' tag
  const name = event.tags.find(([name]) => name === 'name')?.[1];
  if (!name) return false;

  // Check for required 'clone' tag
  const clone = event.tags.find(([name]) => name === 'clone')?.[1];
  if (!clone) return false;

  // Validate that 'clone' is a valid URL
  try {
    new URL(clone);
  } catch {
    return false;
  }

  return true;
}

/**
 * Hook to fetch all repository announcements
 */
export function useRepositories() {
  const { nostr } = useNostr();

  return useQuery({
    queryKey: ['repositories'],
    queryFn: async (c) => {
      const signal = AbortSignal.any([c.signal, AbortSignal.timeout(5000)]);
      const events = await nostr.query([{ kinds: [30617], limit: 50 }], { signal });
      
      // Filter events through validator to ensure they meet NIP-34 requirements
      return events.filter(validateRepositoryEvent);
    },
  });
}

/**
 * Hook to fetch repositories by a specific author
 */
export function useRepositoriesByAuthor(pubkey: string) {
  const { nostr } = useNostr();

  return useQuery({
    queryKey: ['repositories', 'author', pubkey],
    queryFn: async (c) => {
      const signal = AbortSignal.any([c.signal, AbortSignal.timeout(5000)]);
      const events = await nostr.query([{ 
        kinds: [30617], 
        authors: [pubkey],
        limit: 20 
      }], { signal });
      
      return events.filter(validateRepositoryEvent);
    },
    enabled: !!pubkey,
  });
}

/**
 * Hook to fetch a specific repository by naddr
 */
export function useRepository(pubkey: string, identifier: string) {
  const { nostr } = useNostr();

  return useQuery({
    queryKey: ['repository', pubkey, identifier],
    queryFn: async (c) => {
      const signal = AbortSignal.any([c.signal, AbortSignal.timeout(5000)]);
      const events = await nostr.query([{
        kinds: [30617],
        authors: [pubkey],
        '#d': [identifier],
        limit: 1
      }], { signal });
      
      const validEvents = events.filter(validateRepositoryEvent);
      return validEvents[0] || null;
    },
    enabled: !!pubkey && !!identifier,
  });
}

/**
 * Hook to fetch repository state announcements for a specific repository
 */
export function useRepositoryState(pubkey: string, identifier: string) {
  const { nostr } = useNostr();

  return useQuery({
    queryKey: ['repository-state', pubkey, identifier],
    queryFn: async (c) => {
      const signal = AbortSignal.any([c.signal, AbortSignal.timeout(5000)]);
      const events = await nostr.query([{
        kinds: [30618],
        authors: [pubkey],
        '#d': [identifier],
        limit: 1
      }], { signal });
      
      return events[0] || null;
    },
    enabled: !!pubkey && !!identifier,
  });
}

/**
 * Hook to fetch patches for a specific repository
 */
export function useRepositoryPatches(pubkey: string, identifier: string) {
  const { nostr } = useNostr();

  return useQuery({
    queryKey: ['repository-patches', pubkey, identifier],
    queryFn: async (c) => {
      const signal = AbortSignal.any([c.signal, AbortSignal.timeout(5000)]);
      const events = await nostr.query([{
        kinds: [1617],
        '#a': [`30617:${pubkey}:${identifier}`],
        limit: 20
      }], { signal });
      
      return events;
    },
    enabled: !!pubkey && !!identifier,
  });
}

/**
 * Hook to fetch issues for a specific repository
 */
export function useRepositoryIssues(pubkey: string, identifier: string) {
  const { nostr } = useNostr();

  return useQuery({
    queryKey: ['repository-issues', pubkey, identifier],
    queryFn: async (c) => {
      const signal = AbortSignal.any([c.signal, AbortSignal.timeout(5000)]);
      const events = await nostr.query([{
        kinds: [1621],
        '#a': [`30617:${pubkey}:${identifier}`],
        limit: 20
      }], { signal });
      
      return events;
    },
    enabled: !!pubkey && !!identifier,
  });
}