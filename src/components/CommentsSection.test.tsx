import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { nip19 } from 'nostr-tools';
import { TestApp } from '@/test/TestApp';
import { CommentsSection } from './CommentsSection';

// Mock the hooks
vi.mock('@/hooks/useComments', () => ({
  useComments: () => ({
    data: {
      allComments: [],
      topLevelComments: [],
      getDescendants: () => [],
      getDirectReplies: () => [],
    },
    isLoading: false,
    error: null,
  }),
}));

vi.mock('@/hooks/useCurrentUser', () => ({
  useCurrentUser: () => ({
    user: null,
  }),
}));

vi.mock('@/hooks/usePostComment', () => ({
  usePostComment: () => ({
    mutate: vi.fn(),
    isPending: false,
  }),
}));

describe('CommentsSection', () => {
  it('renders comments section with empty state', () => {
    // Create a mock decoded naddr
    const mockDecodedId = {
      type: 'naddr' as const,
      data: {
        kind: 30817,
        pubkey: 'test-pubkey',
        identifier: 'test-identifier',
      }
    };

    render(
      <TestApp>
        <CommentsSection id={mockDecodedId} />
      </TestApp>
    );

    expect(screen.getByText('Comments')).toBeInTheDocument();
    expect(screen.getByText('No comments yet')).toBeInTheDocument();
    expect(screen.getByText('Be the first to share your thoughts!')).toBeInTheDocument();
  });
});