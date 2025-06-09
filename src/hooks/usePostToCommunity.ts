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

      // Build the event - always use kind 11 (threaded text note) for community posts
      const eventTemplate = {
        kind: 11,
        content,
        tags: [
          ...tags,
          ['a', communityTag],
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

      // Build reply tags
      const replyTags = [
        ['e', replyToEvent.id, '', 'reply'],
        ['p', replyToEvent.pubkey],
        ['a', communityTag],
      ];

      // Add any existing 'e' tags from the original post as 'mention' markers
      const existingETags = replyToEvent.tags.filter(([name]) => name === 'e');
      for (const [, eventId, relay] of existingETags) {
        replyTags.push(['e', eventId, relay || '', 'mention']);
      }

      const eventTemplate = {
        kind: 11,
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