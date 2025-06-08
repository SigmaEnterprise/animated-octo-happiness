import { useState } from 'react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useAuthor } from '@/hooks/useAuthor';
import { genUserName } from '@/lib/genUserName';
import type { AppInfo } from '@/hooks/useApps';
import { ExternalLink, Globe, Smartphone, Monitor, ChevronDown, ChevronUp } from 'lucide-react';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Separator } from '@/components/ui/separator';

interface AppCardProps {
  app: AppInfo;
}

const KIND_NAMES: Record<number, string> = {
  1: 'Text Notes',
  6: 'Reposts',
  7: 'Reactions',
  9: 'Chat Messages',
  30023: 'Articles',
  31922: 'Calendar Events',
  31923: 'Calendar Events',
  30402: 'Classified Listings',
  1063: 'File Metadata',
  30078: 'App Data',
  // Add more as needed
};

function getKindName(kind: number): string {
  return KIND_NAMES[kind] || `Kind ${kind}`;
}

function getAppIcon(app: AppInfo): string {
  // Use app picture if available, otherwise use author picture, otherwise fallback
  return app.picture || '';
}

function getAppName(app: AppInfo, authorName?: string): string {
  return app.name || authorName || genUserName(app.pubkey);
}

function openHandler(url: string, _entityType?: string) {
  // For now, just open the URL directly
  // In a real implementation, you'd replace <bech32> with actual entity data
  window.open(url, '_blank', 'noopener,noreferrer');
}

export function AppCard({ app }: AppCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const author = useAuthor(app.pubkey);
  const authorMetadata = author.data?.metadata;
  
  const appName = getAppName(app, authorMetadata?.name);
  const appIcon = getAppIcon(app) || authorMetadata?.picture;
  const appDescription = app.about || authorMetadata?.about;
  const appWebsite = app.website || authorMetadata?.website;
  
  const hasHandlers = app.webHandlers.length > 0 || app.iosHandlers.length > 0 || app.androidHandlers.length > 0;
  const primaryWebHandler = app.webHandlers[0];
  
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
              by {authorMetadata?.name || genUserName(app.pubkey)}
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
                {getKindName(kind)}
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
        
        {/* Action Buttons */}
        <div className="flex-1 flex flex-col justify-end space-y-2 pt-2">
          {primaryWebHandler && (
            <Button 
              onClick={() => openHandler(primaryWebHandler.url, primaryWebHandler.type)}
              className="w-full"
            >
              <ExternalLink className="h-4 w-4 mr-2" />
              Open App
            </Button>
          )}
          
          {appWebsite && (
            <Button 
              variant="outline" 
              onClick={() => window.open(appWebsite, '_blank', 'noopener,noreferrer')}
              className="w-full"
            >
              <Globe className="h-4 w-4 mr-2" />
              Website
            </Button>
          )}
          
          {/* More Details */}
          {(app.supportedKinds.length > 3 || hasHandlers) && (
            <Collapsible open={isExpanded} onOpenChange={setIsExpanded}>
              <CollapsibleTrigger asChild>
                <Button variant="ghost" className="w-full text-sm">
                  {isExpanded ? (
                    <>
                      <ChevronUp className="h-4 w-4 mr-2" />
                      Less Details
                    </>
                  ) : (
                    <>
                      <ChevronDown className="h-4 w-4 mr-2" />
                      More Details
                    </>
                  )}
                </Button>
              </CollapsibleTrigger>
              
              <CollapsibleContent className="space-y-3 mt-3">
                <Separator />
                
                {/* All Supported Kinds */}
                {app.supportedKinds.length > 3 && (
                  <div className="space-y-2">
                    <h4 className="text-sm font-medium">All Supported Event Types</h4>
                    <div className="flex flex-wrap gap-1">
                      {app.supportedKinds.map((kind) => (
                        <Badge key={kind} variant="secondary" className="text-xs">
                          {getKindName(kind)}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
                
                {/* All Handlers */}
                {hasHandlers && (
                  <div className="space-y-2">
                    <h4 className="text-sm font-medium">App Handlers</h4>
                    <div className="space-y-1 text-xs">
                      {app.webHandlers.map((handler, i) => (
                        <div key={i} className="flex items-center justify-between">
                          <span className="text-muted-foreground">Web {handler.type ? `(${handler.type})` : ''}</span>
                          <Button 
                            size="sm" 
                            variant="ghost" 
                            onClick={() => openHandler(handler.url, handler.type)}
                            className="h-6 px-2"
                          >
                            Open
                          </Button>
                        </div>
                      ))}
                      {app.iosHandlers.map((handler, i) => (
                        <div key={i} className="flex items-center justify-between">
                          <span className="text-muted-foreground">iOS</span>
                          <Button 
                            size="sm" 
                            variant="ghost" 
                            onClick={() => openHandler(handler)}
                            className="h-6 px-2"
                          >
                            Open
                          </Button>
                        </div>
                      ))}
                      {app.androidHandlers.map((handler, i) => (
                        <div key={i} className="flex items-center justify-between">
                          <span className="text-muted-foreground">Android</span>
                          <Button 
                            size="sm" 
                            variant="ghost" 
                            onClick={() => openHandler(handler)}
                            className="h-6 px-2"
                          >
                            Open
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </CollapsibleContent>
            </Collapsible>
          )}
        </div>
      </CardContent>
    </Card>
  );
}