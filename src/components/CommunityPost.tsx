import { useState } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { MessageCircle, MoreHorizontal } from 'lucide-react';
import type { NostrEvent } from '@nostrify/nostrify';

import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

import { useAuthor } from '@/hooks/useAuthor';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { useReplyToCommunityPost } from '@/hooks/usePostToCommunity';
import { genUserName } from '@/lib/genUserName';
import { NoteContent } from '@/components/NoteContent';
import { LikeButton } from '@/components/LikeButton';

interface CommunityPostProps {
  event: NostrEvent;
  communityPubkey: string;
  communityIdentifier: string;
  isReply?: boolean;
}

export function CommunityPost({
  event,
  communityPubkey,
  communityIdentifier,
  isReply = false,
}: CommunityPostProps) {
  const [showReplyForm, setShowReplyForm] = useState(false);
  const [replyContent, setReplyContent] = useState('');
  
  const author = useAuthor(event.pubkey);
  const { user } = useCurrentUser();
  const { mutate: replyToPost, isPending: isReplying } = useReplyToCommunityPost();

  const metadata = author.data?.metadata;
  const displayName = metadata?.name || genUserName(event.pubkey);
  const profileImage = metadata?.picture;
  const timeAgo = formatDistanceToNow(new Date(event.created_at * 1000), { addSuffix: true });

  // Check if this is a reply by looking for 'e' tags with 'reply' marker
  const replyToTag = event.tags.find(([name, , , marker]) => name === 'e' && marker === 'reply');
  const isReplyPost = !!replyToTag;

  const handleReply = () => {
    if (!replyContent.trim()) return;
    
    replyToPost({
      content: replyContent,
      replyToEvent: event,
      communityPubkey,
      communityIdentifier,
    }, {
      onSuccess: () => {
        setReplyContent('');
        setShowReplyForm(false);
      },
    });
  };

  const handleCopyEventId = () => {
    navigator.clipboard.writeText(event.id);
  };

  const handleCopyEventJson = () => {
    navigator.clipboard.writeText(JSON.stringify(event, null, 2));
  };

  return (
    <Card className={`${isReply ? 'ml-8 border-l-2 border-l-primary/30' : ''}`}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex items-center space-x-3">
            <Avatar className="h-10 w-10">
              <AvatarImage src={profileImage} alt={displayName} />
              <AvatarFallback>{displayName.slice(0, 2).toUpperCase()}</AvatarFallback>
            </Avatar>
            <div className="flex flex-col">
              <div className="flex items-center space-x-2">
                <span className="font-semibold text-sm">{displayName}</span>
                {isReplyPost && <Badge variant="secondary" className="text-xs">Reply</Badge>}
                {event.kind === 11 && <Badge variant="outline" className="text-xs">Thread</Badge>}
                {event.kind === 1111 && <Badge variant="outline" className="text-xs">Comment</Badge>}
              </div>
              <span className="text-xs text-muted-foreground">{timeAgo}</span>
            </div>
          </div>
          
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={handleCopyEventId}>
                Copy Event ID
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleCopyEventJson}>
                Copy Event JSON
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </CardHeader>
      
      <CardContent className="pt-0">
        <div className="space-y-4">
          {/* Post content */}
          <div className="whitespace-pre-wrap break-words">
            <NoteContent event={event} className="text-sm" />
          </div>
          
          {/* Action buttons */}
          <div className="flex items-center space-x-4 pt-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowReplyForm(!showReplyForm)}
              className="text-muted-foreground hover:text-foreground"
            >
              <MessageCircle className="h-4 w-4 mr-1" />
              Reply
            </Button>
            
            <LikeButton event={event} />
          </div>
          
          {/* Reply form */}
          {showReplyForm && user && (
            <>
              <Separator />
              <div className="space-y-3">
                <Textarea
                  placeholder="Write a reply..."
                  value={replyContent}
                  onChange={(e) => setReplyContent(e.target.value)}
                  className="min-h-[80px]"
                />
                <div className="flex justify-end space-x-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setShowReplyForm(false);
                      setReplyContent('');
                    }}
                  >
                    Cancel
                  </Button>
                  <Button
                    size="sm"
                    onClick={handleReply}
                    disabled={!replyContent.trim() || isReplying}
                  >
                    {isReplying ? 'Posting...' : 'Reply'}
                  </Button>
                </div>
              </div>
            </>
          )}
          
          {!user && showReplyForm && (
            <>
              <Separator />
              <p className="text-sm text-muted-foreground text-center py-2">
                Please log in to reply to posts.
              </p>
            </>
          )}
        </div>
      </CardContent>
    </Card>
  );
}