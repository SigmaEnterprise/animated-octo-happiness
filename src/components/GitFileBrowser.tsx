import { useState, useEffect } from 'react';
import { useGitRepository, type GitFileEntry } from '@/hooks/useGitRepository';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { FileViewer } from '@/components/FileViewer';
import {
  Folder,
  File,
  Download,
  RefreshCw,
  ChevronRight,
  Home,
  GitBranch,
  Calendar,
  User,
  Hash,
  AlertCircle,
  Eye
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface GitFileBrowserProps {
  repoId: string;
  cloneUrl?: string;
  className?: string;
}

interface BreadcrumbItem {
  name: string;
  path: string;
}

export function GitFileBrowser({ repoId, cloneUrl, className }: GitFileBrowserProps) {
  const [currentPath, setCurrentPath] = useState('.');
  const [selectedFile, setSelectedFile] = useState<{ path: string; name: string } | null>(null);
  const { state, isCloned, cloneRepository, useFileList, useLatestCommit } = useGitRepository(repoId, cloneUrl);

  const { data: files, isLoading: filesLoading, error: filesError, refetch } = useFileList(currentPath);
  const { data: latestCommit } = useLatestCommit(currentPath);

  // Automatically start cloning when component mounts if repository isn't cloned
  useEffect(() => {
    if (cloneUrl && !isCloned && !state.isCloning && !state.error) {
      cloneRepository();
    }
  }, [cloneUrl, isCloned, state.isCloning, state.error, cloneRepository]);

  // Build breadcrumb navigation
  const breadcrumbs: BreadcrumbItem[] = [
    { name: 'Root', path: '.' }
  ];

  if (currentPath !== '.') {
    const parts = currentPath.split('/');
    let buildPath = '';

    for (const part of parts) {
      buildPath = buildPath ? `${buildPath}/${part}` : part;
      breadcrumbs.push({
        name: part,
        path: buildPath
      });
    }
  }

  const handleFileClick = (file: GitFileEntry) => {
    if (file.type === 'tree') {
      const newPath = currentPath === '.' ? file.path : `${currentPath}/${file.path}`;
      setCurrentPath(newPath);
    } else {
      // Open file viewer for files
      const fullPath = currentPath === '.' ? file.path : `${currentPath}/${file.path}`;
      setSelectedFile({ path: fullPath, name: file.path });
    }
  };

  const handleBreadcrumbClick = (path: string) => {
    setCurrentPath(path);
  };

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return '';
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return `${(bytes / Math.pow(1024, i)).toFixed(1)} ${sizes[i]}`;
  };

  const formatDate = (timestamp: number) => {
    return new Date(timestamp * 1000).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  if (!cloneUrl) {
    return (
      <Card className={className}>
        <CardContent className="py-8 text-center">
          <GitBranch className="h-8 w-8 text-muted-foreground mx-auto mb-4" />
          <p className="text-muted-foreground">No clone URL available for this repository</p>
        </CardContent>
      </Card>
    );
  }

  if (!isCloned && !state.isCloning) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <GitBranch className="h-5 w-5" />
            Repository Files
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="text-center space-y-4">
            {state.error ? (
              <>
                <p className="text-muted-foreground">
                  Failed to automatically clone repository
                </p>
                <Button onClick={cloneRepository} disabled={state.isCloning}>
                  <Download className="h-4 w-4 mr-2" />
                  Retry Clone
                </Button>
              </>
            ) : (
              <>
                <p className="text-muted-foreground">
                  Preparing to clone repository...
                </p>
                <Button onClick={cloneRepository} disabled={state.isCloning}>
                  <Download className="h-4 w-4 mr-2" />
                  Clone Repository
                </Button>
              </>
            )}
          </div>
          {state.error && (
            <div className="flex items-center gap-2 text-destructive text-sm">
              <AlertCircle className="h-4 w-4" />
              {state.error}
            </div>
          )}
        </CardContent>
      </Card>
    );
  }

  if (state.isCloning) {
    return (
      <Card className={className}>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <GitBranch className="h-5 w-5" />
              Repository Files
            </CardTitle>
            <Skeleton className="h-8 w-8 rounded" />
          </div>

          {/* Breadcrumb Navigation Skeleton */}
          <div className="flex items-center gap-1 text-sm">
            <Skeleton className="h-3 w-3 rounded" />
          </div>

          {/* Latest Commit Info Skeleton */}
          <div className="flex items-center gap-4 text-xs pt-2 border-t">
            <div className="flex items-center gap-1">
              <Skeleton className="h-3 w-3 rounded" />
              <Skeleton className="h-3 w-16" />
            </div>
            <div className="flex items-center gap-1">
              <Skeleton className="h-3 w-3 rounded" />
              <Skeleton className="h-3 w-20" />
            </div>
            <div className="flex items-center gap-1">
              <Skeleton className="h-3 w-3 rounded" />
              <Skeleton className="h-3 w-12" />
            </div>
            <Skeleton className="h-3 flex-1" />
          </div>
        </CardHeader>

        <CardContent>
          {/* File list skeleton */}
          <div className="space-y-1">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="flex items-center gap-3 py-2 px-3">
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <Skeleton className="h-4 w-4" />
                  <Skeleton className="h-4 flex-1 max-w-48" />
                  <Skeleton className="h-3 w-3" />
                </div>
                <div className="flex items-center gap-4">
                  <Skeleton className="h-5 w-12 rounded-full" />
                  <Skeleton className="h-3 w-8" />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={className}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <GitBranch className="h-5 w-5" />
            Repository Files
          </CardTitle>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            <RefreshCw className="h-4 w-4" />
          </Button>
        </div>

        {/* Breadcrumb Navigation */}
        <div className="flex items-center gap-1 text-sm text-muted-foreground">
          {breadcrumbs.map((crumb, index) => (
            <div key={crumb.path} className="flex items-center gap-1">
              {index > 0 && <ChevronRight className="h-3 w-3" />}
              <button
                onClick={() => handleBreadcrumbClick(crumb.path)}
                className="hover:text-foreground transition-colors"
              >
                {index === 0 ? <Home className="h-3 w-3" /> : crumb.name}
              </button>
            </div>
          ))}
        </div>

        {/* Latest Commit Info */}
        {latestCommit && (
          <div className="flex items-center gap-4 text-xs text-muted-foreground pt-2 border-t">
            <div className="flex items-center gap-1">
              <User className="h-3 w-3" />
              {latestCommit.author.name}
            </div>
            <div className="flex items-center gap-1">
              <Calendar className="h-3 w-3" />
              {formatDate(latestCommit.author.timestamp)}
            </div>
            <div className="flex items-center gap-1">
              <Hash className="h-3 w-3" />
              {latestCommit.oid.slice(0, 7)}
            </div>
            <div className="flex-1 truncate">
              {latestCommit.message.split('\n')[0]}
            </div>
          </div>
        )}
      </CardHeader>

      <CardContent>
        {filesLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex items-center gap-3 py-2">
                <Skeleton className="h-4 w-4" />
                <Skeleton className="h-4 flex-1" />
                <Skeleton className="h-4 w-16" />
                <Skeleton className="h-4 w-20" />
              </div>
            ))}
          </div>
        ) : filesError ? (
          <div className="text-center py-8 space-y-4">
            <AlertCircle className="h-8 w-8 text-destructive mx-auto" />
            <div className="space-y-2">
              <p className="text-destructive">Failed to load files</p>
              <p className="text-sm text-muted-foreground">
                {filesError instanceof Error ? filesError.message : 'Unknown error'}
              </p>
              <Button variant="outline" onClick={() => refetch()}>
                <RefreshCw className="h-4 w-4 mr-2" />
                Try Again
              </Button>
            </div>
          </div>
        ) : !files || files.length === 0 ? (
          <div className="text-center py-8">
            <Folder className="h-8 w-8 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground">This directory is empty</p>
          </div>
        ) : (
          <div className="space-y-1">
            {files.map((file) => (
              <div
                key={file.path}
                onClick={() => handleFileClick(file)}
                className={cn(
                  "group flex items-center gap-3 py-2 px-3 rounded-md transition-colors cursor-pointer hover:bg-muted",
                  file.type === 'file' && "hover:bg-primary/5"
                )}
              >
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  {file.type === 'tree' ? (
                    <Folder className="h-4 w-4 text-blue-500 flex-shrink-0" />
                  ) : (
                    <File className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                  )}
                  <span className="truncate font-mono text-sm">{file.path}</span>
                  {file.type === 'tree' ? (
                    <ChevronRight className="h-3 w-3 text-muted-foreground flex-shrink-0" />
                  ) : (
                    <Eye className="h-3 w-3 text-muted-foreground flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
                  )}
                </div>

                <div className="flex items-center gap-4 text-xs text-muted-foreground">
                  {file.type === 'file' && file.size && (
                    <Badge variant="outline" className="text-xs">
                      {formatFileSize(file.size)}
                    </Badge>
                  )}
                  <span className="font-mono">{file.mode}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>

      {/* File Viewer Modal */}
      {selectedFile && (
        <FileViewer
          repoId={repoId}
          filePath={selectedFile.path}
          fileName={selectedFile.name}
          isOpen={!!selectedFile}
          onClose={() => setSelectedFile(null)}
        />
      )}
    </Card>
  );
}