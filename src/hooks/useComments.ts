import { NostrEvent, NostrFilter } from '@nostrify/nostrify';
import { useNostr } from '@nostrify/react';
import { useQuery } from '@tanstack/react-query';
import { nip19 } from 'nostr-tools';

export function useComments(id: nip19.DecodedResult, rootEventId?: string) {
  const { nostr } = useNostr();

  return useQuery({
    queryKey: ['comments', id, rootEventId],
    queryFn: async ({ signal }) => {
      const filter: NostrFilter = { kinds: [1111], limit: 500 };

      switch (id.type) {
        case 'naddr':
          filter['#A'] = [`${id.data.kind}:${id.data.pubkey}:${id.data.identifier}`];
          break;
        case 'note':
          filter['#E'] = [id.data];
          break;
        case 'nevent':
          filter['#E'] = [id.data.id];
          break;
        default:
          throw new Error(`Unsupported NIP-19 type: ${id.type}`);
      }
      
      // Query for all kind 1111 comments that reference this addressable event regardless of depth
      const allComments = await nostr.query(
        [filter],
        { signal: AbortSignal.any([signal, AbortSignal.timeout(5000)]) }
      );

      // Query for deletion events (kind 5) that might reference these comments
      const commentIds = allComments.map(comment => comment.id);
      const deletionEvents = commentIds.length > 0 ? await nostr.query(
        [{
          kinds: [5],
          '#e': commentIds,
          limit: 500,
        }],
        { signal: AbortSignal.any([signal, AbortSignal.timeout(5000)]) }
      ) : [];

      // Create a set of deleted comment IDs
      const deletedCommentIds = new Set<string>();
      for (const deletion of deletionEvents) {
        // Only consider deletion events from the same author as the original comment
        const referencedEventIds = deletion.tags
          .filter(([tagName]) => tagName === 'e')
          .map(([, eventId]) => eventId);
        
        for (const eventId of referencedEventIds) {
          const originalComment = allComments.find(c => c.id === eventId);
          if (originalComment && originalComment.pubkey === deletion.pubkey) {
            deletedCommentIds.add(eventId);
          }
        }
      }

      // Filter out deleted comments
      const activeComments = allComments.filter(comment => !deletedCommentIds.has(comment.id));

      // Helper function to get tag value
      const getTagValue = (event: NostrEvent, tagName: string): string | undefined => {
        const tag = event.tags.find(([name]) => name === tagName);
        return tag?.[1];
      };

      // Filter top-level comments (those with lowercase "a" tag matching the addressable event addr)
      const topLevelComments = activeComments.filter(comment => {
        return (getTagValue(comment, 'A') === getTagValue(comment, 'a')) || (getTagValue(comment, 'E') === getTagValue(comment, 'e'));
      });

      // Helper function to get all descendants of a comment
      const getDescendants = (parentId: string): NostrEvent[] => {
        const directReplies = activeComments.filter(comment => {
          const eTag = getTagValue(comment, 'e');
          return eTag === parentId;
        });

        const allDescendants = [...directReplies];
        
        // Recursively get descendants of each direct reply
        for (const reply of directReplies) {
          allDescendants.push(...getDescendants(reply.id));
        }

        return allDescendants;
      };

      // Create a map of comment ID to its descendants
      const commentDescendants = new Map<string, NostrEvent[]>();
      for (const comment of activeComments) {
        commentDescendants.set(comment.id, getDescendants(comment.id));
      }

      // Sort top-level comments by creation time (newest first)
      const sortedTopLevel = topLevelComments.sort((a, b) => b.created_at - a.created_at);

      return {
        allComments: activeComments,
        topLevelComments: sortedTopLevel,
        deletedCommentIds,
        getDescendants: (commentId: string) => {
          const descendants = commentDescendants.get(commentId) || [];
          // Sort descendants by creation time (oldest first for threaded display)
          return descendants.sort((a, b) => a.created_at - b.created_at);
        },
        getDirectReplies: (commentId: string) => {
          const directReplies = activeComments.filter(comment => {
            const eTag = getTagValue(comment, 'e');
            return eTag === commentId;
          });
          // Sort direct replies by creation time (oldest first for threaded display)
          return directReplies.sort((a, b) => a.created_at - b.created_at);
        }
      };
    },
    enabled: !!id,
  });
}