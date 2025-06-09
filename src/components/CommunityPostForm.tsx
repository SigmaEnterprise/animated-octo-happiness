import { useState } from 'react';
import { Send } from 'lucide-react';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

import { useCurrentUser } from '@/hooks/useCurrentUser';
import { usePostToCommunity } from '@/hooks/usePostToCommunity';
import { genUserName } from '@/lib/genUserName';
import { LoginArea } from '@/components/auth/LoginArea';

interface CommunityPostFormProps {
  communityPubkey: string;
  communityIdentifier: string;
  communityName: string;
}

export function CommunityPostForm({
  communityPubkey,
  communityIdentifier,
  communityName,
}: CommunityPostFormProps) {
  const [content, setContent] = useState('');
  const { user, metadata } = useCurrentUser();
  const { mutate: postToCommunity, isPending } = usePostToCommunity();
  const displayName = metadata?.name || (user ? genUserName(user.pubkey) : '');
  const profileImage = metadata?.picture;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!content.trim() || !user) return;
    
    postToCommunity({
      content: content.trim(),
      communityPubkey,
      communityIdentifier,
    }, {
      onSuccess: () => {
        setContent('');
      },
    });
  };

  if (!user) {
    return (
      <Card>
        <CardContent className="py-8 text-center">
          <div className="space-y-4">
            <p className="text-muted-foreground">
              Join the conversation in {communityName}
            </p>
            <LoginArea className="justify-center" />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-lg">Share with {communityName}</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex space-x-3">
            <Avatar className="h-10 w-10 flex-shrink-0">
              <AvatarImage src={profileImage} alt={displayName} />
              <AvatarFallback>{displayName.slice(0, 2).toUpperCase()}</AvatarFallback>
            </Avatar>
            <div className="flex-1 space-y-3">
              <Textarea
                placeholder={`What's on your mind? Share with ${communityName}...`}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                className="min-h-[100px] resize-none"
                disabled={isPending}
              />
              <div className="flex justify-end">
                <Button
                  type="submit"
                  disabled={!content.trim() || isPending}
                  className="min-w-[100px]"
                >
                  {isPending ? (
                    'Posting...'
                  ) : (
                    <>
                      <Send className="h-4 w-4 mr-2" />
                      Post
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}