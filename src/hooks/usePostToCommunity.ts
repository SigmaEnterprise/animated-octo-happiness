import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNostrPublish } from '@/hooks/useNostrPublish';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import type { NostrEvent } from '@nostrify/nostrify';

interface PostToCommunityParams {
  content: string;
  communityPubkey: string;
  communityIdentifier: string;
  tags?: string[][];
}

/**
 * Hook to post content to a community
 */
export function usePostToCommunity() {
  const { user } = useCurrentUser();
  const { mutateAsync: publishEvent } = useNostrPublish();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (params: PostToCommunityParams) => {
      if (!user) {
        throw new Error('User must be logged in to post to community');
      }

      const {
        content,
        communityPubkey,
        communityIdentifier,
        tags = [],
      } = params;

      // Create the community 'a' tag
      const communityTag = `34550:${communityPubkey}:${communityIdentifier}`;

      // Build the event - always use kind 1111 (comment) for community posts
      // Top-level posts use uppercase 'A' tag to reference the group as root content
      const eventTemplate = {
        kind: 1111,
        content,
        tags: [
          ...tags,
          // Root content (uppercase) - the community itself
          ['A', communityTag],
          ['K', '34550'],
          ['P', communityPubkey],
          // Parent content (lowercase) - same as root for top-level posts
          ['a', communityTag],
          ['k', '34550'],
          ['p', communityPubkey],
        ],
      };

      // Sign and publish the event
      const event = await publishEvent(eventTemplate);
      return event;
    },
    onSuccess: (event, variables) => {
      // Invalidate community posts query to refresh the feed
      queryClient.invalidateQueries({
        queryKey: ['community-posts', variables.communityPubkey, variables.communityIdentifier],
      });
    },
  });
}

/**
 * Hook to reply to a post in a community
 */
export function useReplyToCommunityPost() {
  const { user } = useCurrentUser();
  const { mutateAsync: publishEvent } = useNostrPublish();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (params: {
      content: string;
      replyToEvent: NostrEvent;
      communityPubkey: string;
      communityIdentifier: string;
    }) => {
      if (!user) {
        throw new Error('User must be logged in to reply');
      }

      const { content, replyToEvent, communityPubkey, communityIdentifier } = params;

      // Create the community 'a' tag
      const communityTag = `34550:${communityPubkey}:${communityIdentifier}`;

      // Build reply tags following NIP-22 (Comment) structure
      const replyTags = [
        // Root content (uppercase) - the community itself
        ['A', communityTag],
        ['K', '34550'],
        ['P', communityPubkey],
        // Parent content (lowercase) - the post being replied to
        ['e', replyToEvent.id, '', replyToEvent.pubkey],
        ['k', replyToEvent.kind.toString()],
        ['p', replyToEvent.pubkey],
      ];

      const eventTemplate = {
        kind: 1111,
        content,
        tags: replyTags,
      };

      const event = await publishEvent(eventTemplate);
      return event;
    },
    onSuccess: (event, variables) => {
      // Invalidate community posts query to refresh the feed
      queryClient.invalidateQueries({
        queryKey: ['community-posts', variables.communityPubkey, variables.communityIdentifier],
      });
    },
  });
}