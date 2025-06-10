import type { NostrEvent } from '@nostrify/nostrify';

export interface RepositoryData {
  id: string;
  name?: string;
  description?: string;
  web?: string[];
  clone?: string[];
  relays?: string[];
  maintainers?: string[];
  tags?: string[];
  earliestCommit?: string;
}

export interface RepositoryState {
  refs: Array<{
    name: string;
    commit: string;
    parents?: string[];
  }>;
  head?: string;
}

/**
 * Parse repository announcement event into structured data
 */
export function parseRepositoryEvent(event: NostrEvent): RepositoryData {
  const tags = event.tags;
  
  const id = tags.find(([name]) => name === 'd')?.[1] || '';
  const name = tags.find(([name]) => name === 'name')?.[1] || id;
  const description = tags.find(([name]) => name === 'description')?.[1];
  const earliestCommit = tags.find(([name, _value, marker]) => name === 'r' && marker === 'euc')?.[1];
  
  // Collect multiple values for certain tags
  const web = tags.filter(([name]) => name === 'web').map(([, _value]) => _value).filter(Boolean);
  const clone = tags.filter(([name]) => name === 'clone').map(([, _value]) => _value).filter(Boolean);
  const relays = tags.filter(([name]) => name === 'relays').map(([, _value]) => _value).filter(Boolean);
  const maintainers = tags.filter(([name]) => name === 'maintainers').map(([, _value]) => _value).filter(Boolean);
  const repoTags = tags.filter(([name]) => name === 't').map(([, _value]) => _value).filter(Boolean);

  return {
    id,
    name,
    description,
    web: web.length > 0 ? web : undefined,
    clone: clone.length > 0 ? clone : undefined,
    relays: relays.length > 0 ? relays : undefined,
    maintainers: maintainers.length > 0 ? maintainers : undefined,
    tags: repoTags.length > 0 ? repoTags : undefined,
    earliestCommit,
  };
}

/**
 * Parse repository state event into structured data
 */
export function parseRepositoryState(event: NostrEvent): RepositoryState {
  const tags = event.tags;
  
  const refs: RepositoryState['refs'] = [];
  const head = tags.find(([name]) => name === 'HEAD')?.[1];
  
  // Parse refs tags
  for (const tag of tags) {
    if (tag[0].startsWith('refs/')) {
      const [_name, commit, ...parents] = tag.slice(1);
      if (commit) {
        refs.push({
          name: tag[0],
          commit,
          parents: parents.length > 0 ? parents : undefined,
        });
      }
    }
  }
  
  return {
    refs,
    head,
  };
}

/**
 * Extract issue subject from tags
 */
export function getIssueSubject(event: NostrEvent): string | undefined {
  return event.tags.find(([name]) => name === 'subject')?.[1];
}

/**
 * Extract issue labels from tags
 */
export function getIssueLabels(event: NostrEvent): string[] {
  return event.tags.filter(([name]) => name === 't').map(([, _value]) => _value).filter(Boolean);
}

/**
 * Check if a patch is a root patch
 */
export function isRootPatch(event: NostrEvent): boolean {
  return event.tags.some(([name, _value]) => name === 't' && _value === 'root');
}

/**
 * Check if a patch is a root revision
 */
export function isRootRevision(event: NostrEvent): boolean {
  return event.tags.some(([name, _value]) => name === 't' && _value === 'root-revision');
}

/**
 * Get commit ID from patch event
 */
export function getPatchCommitId(event: NostrEvent): string | undefined {
  return event.tags.find(([name]) => name === 'commit')?.[1];
}

/**
 * Get parent commit ID from patch event
 */
export function getPatchParentCommitId(event: NostrEvent): string | undefined {
  return event.tags.find(([name]) => name === 'parent-commit')?.[1];
}

/**
 * Format repository clone URL for display
 */
export function formatCloneUrl(url: string): string {
  // Remove common prefixes for cleaner display
  return url.replace(/^(https?:\/\/|git@|ssh:\/\/)/, '');
}

/**
 * Get repository display name (fallback to ID if no name)
 */
export function getRepositoryDisplayName(repo: RepositoryData): string {
  return repo.name || repo.id;
}