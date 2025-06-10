import { useState } from 'react';
import { Link } from 'react-router-dom';
import { formatDistanceToNow } from 'date-fns';
import { MessageCircle, MoreHorizontal } from 'lucide-react';
import { nip19 } from 'nostr-tools';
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
  replies?: NostrEvent[];
  isReply?: boolean;
}

export function CommunityPost({
  event,
  communityPubkey,
  communityIdentifier,
  replies = [],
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
  const authorNpub = nip19.npubEncode(event.pubkey);

  // Note: Reply detection is now handled by the threading logic in the parent component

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

  if (isReply) {
    // Nested reply layout - no card wrapper
    return (
      <div className="pl-4 border-l-2 border-l-primary/20 bg-muted/30 rounded-lg p-3 space-y-3">
        <div className="flex items-start justify-between">
          <div className="flex items-center space-x-3">
            <Link to={`/${authorNpub}`} className="flex-shrink-0">
              <Avatar className="h-8 w-8 hover:ring-2 hover:ring-primary/20 transition-all">
                <AvatarImage src={profileImage} alt={displayName} />
                <AvatarFallback>{displayName.slice(0, 2).toUpperCase()}</AvatarFallback>
              </Avatar>
            </Link>
            <div className="flex flex-col">
              <div className="flex items-center space-x-2">
                <Link 
                  to={`/${authorNpub}`} 
                  className="font-semibold text-sm hover:text-primary transition-colors"
                >
                  {displayName}
                </Link>
                <Badge variant="secondary" className="text-xs">Reply</Badge>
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
        
        {/* Reply content */}
        <div className="whitespace-pre-wrap break-words">
          <NoteContent event={event} className="text-sm" />
        </div>
        
        {/* Reply actions */}
        <div className="flex items-center space-x-4">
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
        
        {/* Reply form for nested replies */}
        {showReplyForm && user && (
          <div className="space-y-3 pt-2">
            <Textarea
              placeholder="Write a reply..."
              value={replyContent}
              onChange={(e) => setReplyContent(e.target.value)}
              className="min-h-[60px]"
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
        )}
        
        {!user && showReplyForm && (
          <p className="text-sm text-muted-foreground text-center py-2">
            Please log in to reply to posts.
          </p>
        )}
      </div>
    );
  }

  // Top-level post layout - with card wrapper
  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex items-center space-x-3">
            <Link to={`/${authorNpub}`} className="flex-shrink-0">
              <Avatar className="h-10 w-10 hover:ring-2 hover:ring-primary/20 transition-all">
                <AvatarImage src={profileImage} alt={displayName} />
                <AvatarFallback>{displayName.slice(0, 2).toUpperCase()}</AvatarFallback>
              </Avatar>
            </Link>
            <div className="flex flex-col">
              <div className="flex items-center space-x-2">
                <Link 
                  to={`/${authorNpub}`} 
                  className="font-semibold text-sm hover:text-primary transition-colors"
                >
                  {displayName}
                </Link>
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

          {/* Nested replies */}
          {!isReply && replies.length > 0 && (
            <>
              <Separator className="my-4" />
              <div className="space-y-4">
                <h4 className="text-sm font-medium text-muted-foreground">
                  {replies.length} {replies.length === 1 ? 'reply' : 'replies'}
                </h4>
                <div className="space-y-4">
                  {replies.map((reply) => (
                    <CommunityPost
                      key={reply.id}
                      event={reply}
                      communityPubkey={communityPubkey}
                      communityIdentifier={communityIdentifier}
                      isReply={true}
                    />
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </CardContent>
    </Card>
  );
}