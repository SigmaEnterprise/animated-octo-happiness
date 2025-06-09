import { Users, Calendar } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

import { Layout } from '@/components/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { RelaySelector } from '@/components/RelaySelector';

import { useCommunity, useCommunityPosts, extractCommunityMetadata, organizePostsIntoThreads } from '@/hooks/useCommunity';
import { CommunityPostForm } from '@/components/CommunityPostForm';
import { CommunityPost } from '@/components/CommunityPost';

// Hardcoded Nostr Developers community details
const COMMUNITY_PUBKEY = '0461fcbecc4c3374439932d6b8f11269ccdb7cc973ad7a50ae362db135a474dd';
const COMMUNITY_IDENTIFIER = 'nostr-developers-mbp9sz5o';

export default function CommunityPage() {
  const { data: community, isLoading: communityLoading, error: communityError } = useCommunity(
    COMMUNITY_PUBKEY,
    COMMUNITY_IDENTIFIER
  );
  
  const { data: posts, isLoading: postsLoading, error: postsError } = useCommunityPosts(
    COMMUNITY_PUBKEY,
    COMMUNITY_IDENTIFIER
  );

  const communityMetadata = community ? extractCommunityMetadata(community) : null;
  
  // Organize posts into threads
  const communityTag = `34550:${COMMUNITY_PUBKEY}:${COMMUNITY_IDENTIFIER}`;
  const { topLevelPosts, repliesByParent } = posts ? organizePostsIntoThreads(posts, communityTag) : { topLevelPosts: [], repliesByParent: new Map() };

  return (
    <Layout>
      <div className="max-w-4xl mx-auto space-y-6 px-4">
        {/* Community Header */}
        {communityLoading ? (
          <Card>
            <CardHeader>
              <div className="space-y-3">
                <Skeleton className="h-8 w-64" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-3/4" />
              </div>
            </CardHeader>
          </Card>
        ) : communityError || !communityMetadata ? (
          <Card className="border-destructive/50">
            <CardContent className="py-8 text-center">
              <div className="space-y-4">
                <h2 className="text-xl font-semibold text-destructive">
                  Community Not Found
                </h2>
                <p className="text-muted-foreground">
                  The Nostr Developers community could not be loaded. Try switching to a different relay.
                </p>
                <RelaySelector className="max-w-sm mx-auto" />
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="space-y-3 flex-1">
                  <div className="flex items-center space-x-3">
                    {communityMetadata.image && (
                      <img
                        src={communityMetadata.image}
                        alt={communityMetadata.name}
                        className="h-16 w-16 rounded-lg object-cover"
                      />
                    )}
                    <div>
                      <CardTitle className="text-2xl">{communityMetadata.name}</CardTitle>
                      <div className="flex items-center space-x-4 text-sm text-muted-foreground mt-2">
                        <div className="flex items-center space-x-1">
                          <Users className="h-4 w-4" />
                          <span>{communityMetadata.moderators.length} moderators</span>
                        </div>
                        <div className="flex items-center space-x-1">
                          <Calendar className="h-4 w-4" />
                          <span>
                            Created {formatDistanceToNow(new Date(communityMetadata.createdAt * 1000), { addSuffix: true })}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  {communityMetadata.description && (
                    <p className="text-muted-foreground">{communityMetadata.description}</p>
                  )}
                  
                  <div className="flex flex-wrap gap-2">
                    <Badge variant="secondary">NIP-72 Community</Badge>
                    <Badge variant="outline">Developers</Badge>
                    <Badge variant="outline">Nostr Protocol</Badge>
                  </div>
                </div>
              </div>
            </CardHeader>
          </Card>
        )}

        {/* Post Form */}
        {communityMetadata && (
          <CommunityPostForm
            communityPubkey={COMMUNITY_PUBKEY}
            communityIdentifier={COMMUNITY_IDENTIFIER}
            communityName={communityMetadata.name || 'Community'}
          />
        )}

        {/* Posts Feed */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold">Community Posts</h2>
            {posts && (
              <Badge variant="outline">
                {topLevelPosts.length} {topLevelPosts.length === 1 ? 'thread' : 'threads'}
              </Badge>
            )}
          </div>

          {postsLoading ? (
            <div className="space-y-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <Card key={i}>
                  <CardHeader>
                    <div className="flex items-center space-x-3">
                      <Skeleton className="h-10 w-10 rounded-full" />
                      <div className="space-y-1">
                        <Skeleton className="h-4 w-24" />
                        <Skeleton className="h-3 w-16" />
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      <Skeleton className="h-4 w-full" />
                      <Skeleton className="h-4 w-4/5" />
                      <Skeleton className="h-4 w-3/5" />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : postsError ? (
            <Card className="border-dashed">
              <CardContent className="py-12 text-center">
                <div className="space-y-4">
                  <p className="text-muted-foreground">
                    Failed to load community posts. Try switching to a different relay.
                  </p>
                  <RelaySelector className="max-w-sm mx-auto" />
                </div>
              </CardContent>
            </Card>
          ) : !posts || topLevelPosts.length === 0 ? (
            <Card className="border-dashed">
              <CardContent className="py-12 text-center">
                <div className="space-y-4">
                  <p className="text-muted-foreground">
                    No posts found in this community yet. Be the first to share something!
                  </p>
                  <RelaySelector className="max-w-sm mx-auto" />
                </div>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-6">
              {topLevelPosts.map((post) => (
                <div key={post.id} className="space-y-4">
                  {/* Top-level post */}
                  <CommunityPost
                    event={post}
                    communityPubkey={COMMUNITY_PUBKEY}
                    communityIdentifier={COMMUNITY_IDENTIFIER}
                  />
                  
                  {/* Replies to this post */}
                  {repliesByParent.has(post.id) && (
                    <div className="space-y-3">
                      {repliesByParent.get(post.id)!.map((reply) => (
                        <CommunityPost
                          key={reply.id}
                          event={reply}
                          communityPubkey={COMMUNITY_PUBKEY}
                          communityIdentifier={COMMUNITY_IDENTIFIER}
                          isReply={true}
                        />
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}