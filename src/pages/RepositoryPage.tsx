import { useParams } from 'react-router-dom';
import { nip19 } from 'nostr-tools';
import { useSeoMeta } from '@unhead/react';
import { Layout } from '@/components/Layout';
import { useRepository, useRepositoryState, useRepositoryPatches, useRepositoryIssues } from '@/hooks/useRepositories';
import { useAuthor } from '@/hooks/useAuthor';
import { parseRepositoryEvent, parseRepositoryState, getRepositoryDisplayName, getIssueSubject, getIssueLabels, isRootPatch } from '@/lib/repository';
import { genUserName } from '@/lib/genUserName';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { NoteContent } from '@/components/NoteContent';
import { GitBranch, Globe, Copy, Users, Tag, GitPullRequest, AlertCircle, Calendar, ExternalLink, Plus, MessageSquare, FolderOpen } from 'lucide-react';
import { useToast } from '@/hooks/useToast';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { Link } from 'react-router-dom';
import { CommentsSection } from '@/components/CommentsSection';
import { SubmitPatchDialog } from '@/components/SubmitPatchDialog';
import { GitFileBrowser } from '@/components/GitFileBrowser';

export default function RepositoryPage() {
  const params = useParams<{ nip19: string }>();
  const { toast } = useToast();

  // Decode naddr to get pubkey and identifier
  const decoded = params.nip19 ? (() => {
    try {
      const result = nip19.decode(params.nip19);
      if (result.type === 'naddr' && result.data.kind === 30617) {
        return result.data;
      }
    } catch {
      // Invalid naddr
    }
    return null;
  })() : null;

  const { data: repository, isLoading: repoLoading } = useRepository(
    decoded?.pubkey || '',
    decoded?.identifier || ''
  );
  const { data: repoState } = useRepositoryState(
    decoded?.pubkey || '',
    decoded?.identifier || ''
  );
  const { data: patches } = useRepositoryPatches(
    decoded?.pubkey || '',
    decoded?.identifier || ''
  );
  const { data: issues } = useRepositoryIssues(
    decoded?.pubkey || '',
    decoded?.identifier || ''
  );

  const author = useAuthor(repository?.pubkey || '');
  const { user } = useCurrentUser();

  const repoData = repository ? parseRepositoryEvent(repository) : null;
  const authorName = author.data?.metadata?.name ?? genUserName(repository?.pubkey || '');

  useSeoMeta({
    title: repoData ? `${getRepositoryDisplayName(repoData)} | Repository | NostrHub` : 'Repository | NostrHub',
    description: repoData?.description ? `${repoData.description} - Git repository by ${authorName} on NostrHub.` : `Git repository by ${authorName} on NostrHub. Browse code, submit patches, and report issues.`,
  });

  if (!decoded) {
    return (
      <Layout>
        <div className="max-w-4xl mx-auto">
          <Card className="border-destructive/50">
            <CardContent className="py-12 text-center">
              <p className="text-destructive">Invalid repository address</p>
            </CardContent>
          </Card>
        </div>
      </Layout>
    );
  }

  if (repoLoading) {
    return (
      <Layout>
        <div className="max-w-4xl mx-auto space-y-6">
          <Card>
            <CardHeader>
              <div className="space-y-4">
                <Skeleton className="h-8 w-1/2" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-3/4" />
                <div className="flex items-center space-x-2">
                  <Skeleton className="h-8 w-8 rounded-full" />
                  <Skeleton className="h-4 w-32" />
                </div>
              </div>
            </CardHeader>
          </Card>
        </div>
      </Layout>
    );
  }

  if (!repository) {
    return (
      <Layout>
        <div className="max-w-4xl mx-auto">
          <Card className="border-dashed">
            <CardContent className="py-12 text-center">
              <p className="text-muted-foreground">Repository not found</p>
            </CardContent>
          </Card>
        </div>
      </Layout>
    );
  }

  const state = repoState ? parseRepositoryState(repoState) : null;
  const authorAvatar = author.data?.metadata?.picture;

  const handleCopyClone = (url: string) => {
    navigator.clipboard.writeText(url);
    toast({
      title: "Copied to clipboard",
      description: "Clone URL copied to clipboard",
    });
  };

  const rootPatches = patches?.filter(isRootPatch) || [];

  return (
    <Layout>
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Repository Header */}
        <Card>
          <CardHeader>
            <div className="space-y-4">
              <div className="flex items-start justify-between">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <GitBranch className="h-8 w-8 text-primary" />
                    <h1 className="text-3xl font-bold gradient-text">
                      {repoData ? getRepositoryDisplayName(repoData) : 'Repository'}
                    </h1>
                  </div>
                  {repoData?.description && (
                    <p className="text-muted-foreground text-lg">
                      {repoData?.description}
                    </p>
                  )}
                </div>
              </div>

              {/* Author */}
              <div className="flex items-center space-x-3">
                <Link to={`/${nip19.npubEncode(repository.pubkey)}`}>
                  <Avatar className="h-8 w-8 hover:ring-2 hover:ring-primary/20 transition-all cursor-pointer">
                    <AvatarImage src={authorAvatar} alt={authorName} />
                    <AvatarFallback>
                      {authorName.slice(0, 2).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                </Link>
                <div>
                  <Link
                    to={`/${nip19.npubEncode(repository.pubkey)}`}
                    className="font-medium hover:text-primary transition-colors"
                  >
                    {authorName}
                  </Link>
                  <p className="text-sm text-muted-foreground">Repository owner</p>
                </div>
              </div>

              {/* Tags */}
              {repoData?.tags && repoData?.tags.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {repoData?.tags.map((tag) => (
                    <Badge key={tag} variant="secondary">
                      <Tag className="h-3 w-3 mr-1" />
                      {tag}
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          </CardHeader>

          <CardContent className="space-y-6">
            {/* Clone URLs */}
            {repoData?.clone && repoData?.clone.length > 0 && (
              <div className="space-y-3">
                <h3 className="font-semibold flex items-center gap-2">
                  <GitBranch className="h-4 w-4" />
                  Clone Repository
                </h3>
                {repoData?.clone.map((url, index) => (
                  <div key={index} className="flex items-center space-x-2">
                    <code className="flex-1 bg-muted px-3 py-2 rounded font-mono text-sm">
                      git clone {url}
                    </code>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleCopyClone(`git clone ${url}`)}
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}

            {/* Web URLs */}
            {repoData?.web && repoData?.web.length > 0 && (
              <div className="space-y-2">
                <h3 className="font-semibold flex items-center gap-2">
                  <Globe className="h-4 w-4" />
                  Browse Online
                </h3>
                {repoData?.web.map((url, index) => (
                  <a
                    key={index}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 text-primary hover:underline"
                  >
                    {url}
                    <ExternalLink className="h-4 w-4" />
                  </a>
                ))}
              </div>
            )}

            {/* Maintainers */}
            {repoData?.maintainers && repoData?.maintainers.length > 0 && (
              <div className="space-y-2">
                <h3 className="font-semibold flex items-center gap-2">
                  <Users className="h-4 w-4" />
                  Maintainers
                </h3>
                <div className="space-y-1">
                  {repoData?.maintainers.map((maintainer, index) => (
                    <div key={index} className="text-sm text-muted-foreground">
                      {maintainer}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Repository State */}
        {state && state.refs.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <GitBranch className="h-5 w-5" />
                Branches & Tags
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {state.head && (
                  <div className="text-sm text-muted-foreground mb-3">
                    HEAD: {state.head}
                  </div>
                )}
                {state.refs.map((ref, index) => (
                  <div key={index} className="flex items-center justify-between py-2 border-b border-border/50 last:border-0">
                    <div className="space-y-1">
                      <div className="font-mono text-sm">{ref.name}</div>
                      {ref.parents && ref.parents.length > 0 && (
                        <div className="text-xs text-muted-foreground">
                          Parents: {ref.parents.join(', ')}
                        </div>
                      )}
                    </div>
                    <code className="text-xs bg-muted px-2 py-1 rounded">
                      {ref.commit.slice(0, 8)}
                    </code>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Tabs for Files, Discussions, Patches and Issues */}
        <Tabs defaultValue="files" className="space-y-4">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="files" className="flex items-center gap-2">
              <FolderOpen className="h-4 w-4" />
              Files
            </TabsTrigger>
            <TabsTrigger value="discussions" className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4" />
              Discussions
            </TabsTrigger>
            <TabsTrigger value="patches" className="flex items-center gap-2">
              <GitPullRequest className="h-4 w-4" />
              Patches ({rootPatches.length})
            </TabsTrigger>
            <TabsTrigger value="issues" className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4" />
              Issues ({issues?.length || 0})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="files" className="space-y-4">
            <GitFileBrowser
              repoId={repoData?.id || decoded?.identifier || ''}
              cloneUrl={repoData?.clone?.[0]}
            />
          </TabsContent>

          <TabsContent value="discussions" className="space-y-4">
            <CommentsSection
              id={nip19.decode(params.nip19!)}
              title="Discussions"
              emptyStateMessage="No discussions yet"
              emptyStateSubtitle="Start a discussion about this repository!"
            />
          </TabsContent>

          <TabsContent value="patches" className="space-y-4">
            {/* Submit Patch Button */}
            <div className="flex justify-end">
              <SubmitPatchDialog>
                <Button variant="outline">
                  <GitPullRequest className="h-4 w-4 mr-2" />
                  Submit Patch
                </Button>
              </SubmitPatchDialog>
            </div>

            {rootPatches.length === 0 ? (
              <Card className="border-dashed">
                <CardContent className="py-8 text-center space-y-4">
                  <GitPullRequest className="h-8 w-8 text-muted-foreground mx-auto" />
                  <div className="space-y-2">
                    <p className="text-muted-foreground">No patches submitted yet</p>
                    <p className="text-sm text-muted-foreground">
                      Be the first to contribute to this repository!
                    </p>
                  </div>
                  <SubmitPatchDialog>
                    <Button>
                      <GitPullRequest className="h-4 w-4 mr-2" />
                      Submit Patch
                    </Button>
                  </SubmitPatchDialog>
                </CardContent>
              </Card>
            ) : (
              rootPatches.map((patch) => (
                <Card key={patch.id}>
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="space-y-1">
                        <h4 className="font-semibold">Patch #{patch.id.slice(0, 8)}</h4>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Calendar className="h-4 w-4" />
                          {new Date(patch.created_at * 1000).toLocaleDateString()}
                        </div>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="prose prose-sm max-w-none">
                      <NoteContent event={patch} />
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>

          <TabsContent value="issues" className="space-y-4">
            {/* Create Issue Button */}
            {user && (
              <div className="flex justify-end">
                <Button asChild>
                  <Link to={`/repositories/${params.nip19}/issues/create`}>
                    <Plus className="h-4 w-4 mr-2" />
                    Create Issue
                  </Link>
                </Button>
              </div>
            )}

            {!issues || issues.length === 0 ? (
              <Card className="border-dashed">
                <CardContent className="py-8 text-center space-y-4">
                  <AlertCircle className="h-8 w-8 text-muted-foreground mx-auto" />
                  <div className="space-y-2">
                    <p className="text-muted-foreground">No issues reported yet</p>
                    {user && (
                      <p className="text-sm text-muted-foreground">
                        Be the first to report an issue or request a feature!
                      </p>
                    )}
                  </div>
                  {user && (
                    <Button asChild>
                      <Link to={`/repositories/${params.nip19}/issues/create`}>
                        <Plus className="h-4 w-4 mr-2" />
                        Create Issue
                      </Link>
                    </Button>
                  )}
                </CardContent>
              </Card>
            ) : (
              issues.map((issue) => {
                const subject = getIssueSubject(issue);
                const labels = getIssueLabels(issue);

                return (
                  <Link to={`/repositories/${params.nip19}/issues/${issue.id}`}>
                  <Card key={issue.id}>
                    <CardHeader>
                      <div className="space-y-2">
                        {subject && (
                          <h4 className="font-semibold">{subject}</h4>
                        )}
                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                          <div className="flex items-center gap-1">
                            <Calendar className="h-4 w-4" />
                            {new Date(issue.created_at * 1000).toLocaleDateString()}
                          </div>
                          <div>#{issue.id.slice(0, 8)}</div>
                        </div>
                        {labels.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {labels.map((label) => (
                              <Badge key={label} variant="outline" className="text-xs">
                                {label}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="prose prose-sm max-w-none">
                        <NoteContent event={issue} />
                      </div>
                    </CardContent>
                  </Card>
                </Link>
                );
              })
            )}
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
}