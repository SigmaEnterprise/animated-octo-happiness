import { Layout } from '@/components/Layout';
import { AnnounceRepositoryForm } from '@/components/AnnounceRepositoryForm';
import { GitBranch } from 'lucide-react';

export default function AnnounceRepositoryPage() {
  return (
    <Layout>
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold gradient-text flex items-center gap-2">
            <GitBranch className="h-8 w-8" />
            Announce Repository
          </h1>
          <p className="text-muted-foreground">
            Share your git repository on Nostr using NIP-34. This will announce your repository's existence and allow others to discover it, submit patches, and report issues.
          </p>
        </div>

        <AnnounceRepositoryForm />
      </div>
    </Layout>
  );
}