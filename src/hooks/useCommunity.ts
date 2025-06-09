import { useQuery } from '@tanstack/react-query';
import { useNostr } from '@nostrify/react';
import type { NostrEvent } from '@nostrify/nostrify';

/**
 * Hook to fetch a specific community definition (kind 34550)
 */
export function useCommunity(pubkey: string, identifier: string) {
  const { nostr } = useNostr();

  return useQuery({
    queryKey: ['community', pubkey, identifier],
    queryFn: async (c) => {
      const signal = AbortSignal.any([c.signal, AbortSignal.timeout(5000)]);
      
      const events = await nostr.query([{
        kinds: [34550],
        authors: [pubkey],
        '#d': [identifier],
        limit: 1,
      }], { signal });

      return events[0] || null;
    },
    enabled: !!pubkey && !!identifier,
  });
}

/**
 * Hook to fetch posts in a community
 */
export function useCommunityPosts(pubkey: string, identifier: string) {
  const { nostr } = useNostr();

  return useQuery({
    queryKey: ['community-posts', pubkey, identifier],
    queryFn: async (c) => {
      const signal = AbortSignal.any([c.signal, AbortSignal.timeout(5000)]);
      
      // Query for events that reference this community
      const communityTag = `34550:${pubkey}:${identifier}`;
      
      // Query only kind 1111 (comments) for community posts
      // Use #A tag to find posts that reference this community as root content
      const events = await nostr.query([{
        kinds: [1111],
        '#A': [communityTag],
        limit: 50,
      }], { signal });

      // Sort by created_at descending (newest first)
      return events.sort((a, b) => b.created_at - a.created_at);
    },
    enabled: !!pubkey && !!identifier,
  });
}

/**
 * Validate if an event is a proper community definition
 */
export function validateCommunityEvent(event: NostrEvent): boolean {
  if (event.kind !== 34550) return false;
  
  // Must have a 'd' tag (identifier)
  const dTag = event.tags.find(([name]) => name === 'd')?.[1];
  if (!dTag) return false;
  
  return true;
}

/**
 * Extract community metadata from a community definition event
 */
export function extractCommunityMetadata(event: NostrEvent) {
  if (!validateCommunityEvent(event)) return null;
  
  const dTag = event.tags.find(([name]) => name === 'd')?.[1];
  const nameTag = event.tags.find(([name]) => name === 'name')?.[1];
  const descriptionTag = event.tags.find(([name]) => name === 'description')?.[1];
  const imageTag = event.tags.find(([name]) => name === 'image')?.[1];
  
  // Get moderators
  const moderators = event.tags
    .filter(([name, , , role]) => name === 'p' && role === 'moderator')
    .map(([, pubkey]) => pubkey);
  
  // Get relays
  const relays = event.tags
    .filter(([name]) => name === 'relay')
    .map(([, url, marker]) => ({ url, marker }));
  
  return {
    identifier: dTag,
    name: nameTag || dTag,
    description: descriptionTag,
    image: imageTag,
    moderators,
    relays,
    author: event.pubkey,
    createdAt: event.created_at,
  };
}

/**
 * Check if an event is a top-level post (comments on the community itself)
 */
export function isTopLevelPost(event: NostrEvent, communityTag: string): boolean {
  // Top-level posts have lowercase 'a' tag matching the community
  // and no lowercase 'e' tag (no parent post)
  const hasATag = event.tags.some(([name, value]) => name === 'a' && value === communityTag);
  const hasETag = event.tags.some(([name]) => name === 'e');
  
  return hasATag && !hasETag;
}

/**
 * Get the parent post ID for a reply
 */
export function getParentPostId(event: NostrEvent): string | null {
  // Replies have lowercase 'e' tag pointing to parent post
  const eTag = event.tags.find(([name]) => name === 'e');
  return eTag ? eTag[1] : null;
}

/**
 * Organize posts into threaded structure
 */
export function organizePostsIntoThreads(events: NostrEvent[], communityTag: string) {
  const topLevelPosts: NostrEvent[] = [];
  const replies: NostrEvent[] = [];
  
  // Separate top-level posts from replies
  events.forEach(event => {
    if (isTopLevelPost(event, communityTag)) {
      topLevelPosts.push(event);
    } else {
      replies.push(event);
    }
  });
  
  // Sort top-level posts by creation time (newest first)
  topLevelPosts.sort((a, b) => b.created_at - a.created_at);
  
  // Create a map of replies by parent post ID
  const repliesByParent = new Map<string, NostrEvent[]>();
  replies.forEach(reply => {
    const parentId = getParentPostId(reply);
    if (parentId) {
      if (!repliesByParent.has(parentId)) {
        repliesByParent.set(parentId, []);
      }
      repliesByParent.get(parentId)!.push(reply);
    }
  });
  
  // Sort replies within each thread by creation time (oldest first for chronological reading)
  repliesByParent.forEach(replyList => {
    replyList.sort((a, b) => a.created_at - b.created_at);
  });
  
  return {
    topLevelPosts,
    repliesByParent,
  };
}