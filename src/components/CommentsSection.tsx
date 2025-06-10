import { GenericCommentsSection } from '@/components/GenericCommentsSection';

interface CommentsSectionProps {
  naddr: string;
}

export function CommentsSection({ naddr }: CommentsSectionProps) {
  return (
    <GenericCommentsSection 
      naddr={naddr}
      title="Comments"
      emptyStateMessage="No comments yet"
      emptyStateSubtitle="Be the first to share your thoughts on this NIP!"
    />
  );
}