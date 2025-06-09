import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Layout } from '@/components/Layout';
import { CustomNipCard } from '@/components/CustomNipCard';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { useMyNips } from '@/hooks/useMyNips';
import { useMyApps } from '@/hooks/useMyApps';
import { DeleteNipDialog } from '@/components/DeleteNipDialog';
import { LoginArea } from '@/components/auth/LoginArea';
import { AppCardSkeleton } from '@/components/AppCardSkeleton';
import { RelaySelector } from '@/components/RelaySelector';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { 
  Plus, 
  Edit, 
  FileText, 
  Smartphone, 
  MoreVertical, 
  Trash2, 
  ExternalLink, 
  Globe, 
  Monitor,
  User
} from 'lucide-react';
import { nip19 } from 'nostr-tools';
import { NostrEvent } from '@/types/nostr';
import { useAuthor } from '@/hooks/useAuthor';
import { genUserName } from '@/lib/genUserName';
import type { AppInfo } from '@/hooks/useApps';

function MyAppCard({ app }: { app: AppInfo }) {
  const author = useAuthor(app.pubkey);
  const authorMetadata = author.data?.metadata;
  
  const appName = app.name || authorMetadata?.name || genUserName(app.pubkey);
  const appIcon = app.picture || authorMetadata?.picture;
  const appDescription = app.about || authorMetadata?.about;
  const appWebsite = app.website || authorMetadata?.website;
  
  // Create naddr for editing
  const naddr = nip19.naddrEncode({
    identifier: app.dTag,
    pubkey: app.pubkey,
    kind: 31990,
  });

  const hasHandlers = app.webHandlers.length > 0 || app.iosHandlers.length > 0 || app.androidHandlers.length > 0;
  
  return (
    <Card className="h-full flex flex-col hover:shadow-lg transition-all duration-300 hover:border-primary/50">
      <CardHeader className="pb-3">
        <div className="flex items-start space-x-3">
          <Avatar className="h-12 w-12 border-2 border-primary/20">
            <AvatarImage src={appIcon} alt={appName} />
            <AvatarFallback className="bg-primary/10 text-primary font-semibold">
              {appName.slice(0, 2).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-lg leading-tight truncate">{appName}</h3>
            <p className="text-sm text-muted-foreground mt-1">
              {app.supportedKinds.length} event type{app.supportedKinds.length !== 1 ? 's' : ''}
            </p>
          </div>
        </div>
        
        {appDescription && (
          <p className="text-sm text-muted-foreground line-clamp-2 mt-2">
            {appDescription}
          </p>
        )}
      </CardHeader>
      
      <CardContent className="flex-1 flex flex-col space-y-4">
        {/* Supported Event Types */}
        <div className="space-y-2">
          <h4 className="text-sm font-medium text-muted-foreground">Supports</h4>
          <div className="flex flex-wrap gap-1">
            {app.supportedKinds.slice(0, 3).map((kind) => (
              <Badge key={kind} variant="secondary" className="text-xs">
                Kind {kind}
              </Badge>
            ))}
            {app.supportedKinds.length > 3 && (
              <Badge variant="outline" className="text-xs">
                +{app.supportedKinds.length - 3} more
              </Badge>
            )}
          </div>
        </div>
        
        {/* Platform Availability */}
        {hasHandlers && (
          <div className="space-y-2">
            <h4 className="text-sm font-medium text-muted-foreground">Available on</h4>
            <div className="flex items-center space-x-3 text-sm">
              {app.webHandlers.length > 0 && (
                <div className="flex items-center space-x-1 text-muted-foreground">
                  <Globe className="h-4 w-4" />
                  <span>Web</span>
                </div>
              )}
              {app.iosHandlers.length > 0 && (
                <div className="flex items-center space-x-1 text-muted-foreground">
                  <Smartphone className="h-4 w-4" />
                  <span>iOS</span>
                </div>
              )}
              {app.androidHandlers.length > 0 && (
                <div className="flex items-center space-x-1 text-muted-foreground">
                  <Monitor className="h-4 w-4" />
                  <span>Android</span>
                </div>
              )}
            </div>
          </div>
        )}
        
        {/* Action Buttons */}
        <div className="flex-1 flex flex-col justify-end space-y-2 pt-2">
          <div className="flex space-x-2">
            <Button asChild className="flex-1">
              <Link to={`/apps/edit/${naddr}`}>
                <Edit className="h-4 w-4 mr-2" />
                Edit
              </Link>
            </Button>
            {appWebsite && (
              <Button 
                variant="outline"
                onClick={() => window.open(appWebsite, '_blank', 'noopener,noreferrer')}
                className="flex-1"
              >
                <ExternalLink className="h-4 w-4 mr-2" />
                Open
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function MyNipCard({ event }: { event: NostrEvent }) {
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  
  const title = event.tags.find((tag: string[]) => tag[0] === 'title')?.[1] || 'Untitled NIP';
  const dTag = event.tags.find((tag: string[]) => tag[0] === 'd')?.[1] || '';
  
  const naddr = nip19.naddrEncode({
    identifier: dTag,
    pubkey: event.pubkey,
    kind: event.kind,
  });

  const actions = (
    <div className="flex items-center space-x-2">
      <Button size="sm" asChild>
        <Link to={`/edit/${naddr}`}>
          <Edit className="h-4 w-4 mr-2" />
          Edit
        </Link>
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="sm">
            <MoreVertical className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem
            onClick={() => setDeleteDialogOpen(true)}
            className="text-destructive focus:text-destructive"
          >
            <Trash2 className="h-4 w-4 mr-2" />
            Delete NIP
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );

  return (
    <>
      <CustomNipCard 
        event={event} 
        maxKinds={3} 
        actions={actions}
        className="hover:shadow-md"
      />

      <DeleteNipDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        event={event}
        title={title}
      />
    </>
  );
}

export default function MyContentPage() {
  const { user } = useCurrentUser();
  const { data: myNips, isLoading: nipsLoading, error: nipsError } = useMyNips();
  const { data: myApps, isLoading: appsLoading, error: appsError } = useMyApps();

  if (!user) {
    return (
      <Layout>
        <div className="space-y-6">
          <div className="text-center space-y-4">
            <div className="flex items-center justify-center space-x-3">
              <div className="relative">
                <User className="h-8 w-8 text-primary" />
                <div className="absolute inset-0 bg-primary/20 rounded-full blur-xl"></div>
              </div>
              <h1 className="text-3xl sm:text-4xl font-bold gradient-text">My Content</h1>
            </div>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              View and manage your custom NIPs and submitted applications.
            </p>
          </div>

          <Card>
            <CardContent className="py-12 px-8 text-center">
              <div className="space-y-4">
                <p className="text-muted-foreground">
                  Please log in to view your content.
                </p>
                <LoginArea className="max-w-60 mx-auto" />
              </div>
            </CardContent>
          </Card>
        </div>
      </Layout>
    );
  }

  const totalNips = myNips?.length || 0;
  const totalApps = myApps?.length || 0;

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div className="text-center space-y-4">
          <div className="flex items-center justify-center space-x-3">
            <div className="relative">
              <User className="h-8 w-8 text-primary" />
              <div className="absolute inset-0 bg-primary/20 rounded-full blur-xl"></div>
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold gradient-text">My Content</h1>
          </div>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            View and manage your custom NIPs and submitted applications.
          </p>
          
          {/* Stats */}
          <div className="flex items-center justify-center space-x-6 text-sm text-muted-foreground">
            <div className="flex items-center space-x-2">
              <FileText className="h-4 w-4" />
              <span>{totalNips} NIP{totalNips !== 1 ? 's' : ''}</span>
            </div>
            <div className="flex items-center space-x-2">
              <Smartphone className="h-4 w-4" />
              <span>{totalApps} App{totalApps !== 1 ? 's' : ''}</span>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="nips" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="nips" className="flex items-center space-x-2">
              <FileText className="h-4 w-4" />
              <span>My NIPs ({totalNips})</span>
            </TabsTrigger>
            <TabsTrigger value="apps" className="flex items-center space-x-2">
              <Smartphone className="h-4 w-4" />
              <span>My Apps ({totalApps})</span>
            </TabsTrigger>
          </TabsList>

          {/* NIPs Tab */}
          <TabsContent value="nips" className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold">Custom NIPs</h2>
              <Button asChild className="bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70">
                <Link to="/create">
                  <Plus className="h-4 w-4 mr-2" />
                  Create New NIP
                </Link>
              </Button>
            </div>

            {nipsLoading ? (
              <div className="space-y-4">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Card key={i}>
                    <CardContent className="p-4">
                      <div className="space-y-3">
                        <Skeleton className="h-6 w-3/4" />
                        <div className="flex items-center space-x-2">
                          <Skeleton className="h-4 w-16" />
                          <Skeleton className="h-4 w-20" />
                        </div>
                        <div className="space-y-2">
                          <Skeleton className="h-4 w-full" />
                          <Skeleton className="h-4 w-2/3" />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : nipsError ? (
              <Card className="border-dashed">
                <CardContent className="py-12 px-8 text-center">
                  <div className="max-w-sm mx-auto space-y-6">
                    <p className="text-muted-foreground">
                      Failed to load your NIPs. Try switching to a different relay?
                    </p>
                    <RelaySelector className="w-full" />
                  </div>
                </CardContent>
              </Card>
            ) : myNips && myNips.length > 0 ? (
              <div className="space-y-4">
                {myNips.map((event) => (
                  <MyNipCard key={event.id} event={event} />
                ))}
              </div>
            ) : (
              <Card className="border-dashed">
                <CardContent className="py-12 px-8 text-center">
                  <div className="max-w-sm mx-auto space-y-6">
                    <div className="space-y-2">
                      <FileText className="h-12 w-12 text-muted-foreground mx-auto" />
                      <h3 className="text-lg font-medium">No NIPs Yet</h3>
                      <p className="text-muted-foreground">
                        You haven't created any custom NIPs yet. Create your first one to get started!
                      </p>
                    </div>
                    <Button asChild>
                      <Link to="/create">
                        <Plus className="h-4 w-4 mr-2" />
                        Create Your First NIP
                      </Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Apps Tab */}
          <TabsContent value="apps" className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold">Submitted Apps</h2>
              <Button asChild className="bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70">
                <Link to="/apps/submit">
                  <Plus className="h-4 w-4 mr-2" />
                  Submit New App
                </Link>
              </Button>
            </div>

            {appsLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {Array.from({ length: 6 }).map((_, i) => (
                  <AppCardSkeleton key={i} />
                ))}
              </div>
            ) : appsError ? (
              <Card className="border-dashed">
                <CardContent className="py-12 px-8 text-center">
                  <div className="max-w-sm mx-auto space-y-6">
                    <p className="text-muted-foreground">
                      Failed to load your apps. Try switching to a different relay?
                    </p>
                    <RelaySelector className="w-full" />
                  </div>
                </CardContent>
              </Card>
            ) : myApps && myApps.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {myApps.map((app) => (
                  <MyAppCard key={app.id} app={app} />
                ))}
              </div>
            ) : (
              <Card className="border-dashed">
                <CardContent className="py-12 px-8 text-center">
                  <div className="max-w-sm mx-auto space-y-6">
                    <div className="space-y-2">
                      <Smartphone className="h-12 w-12 text-muted-foreground mx-auto" />
                      <h3 className="text-lg font-medium">No Apps Yet</h3>
                      <p className="text-muted-foreground">
                        You haven't submitted any apps yet. Submit your first app to get started!
                      </p>
                    </div>
                    <Button asChild>
                      <Link to="/apps/submit">
                        <Plus className="h-4 w-4 mr-2" />
                        Submit Your First App
                      </Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
}