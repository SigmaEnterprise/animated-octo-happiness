import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { nip19 } from 'nostr-tools';
import { TestApp } from '@/test/TestApp';
import { CommunityPost } from './CommunityPost';
import type { NostrEvent } from '@nostrify/nostrify';

const mockPubkey = '0461fcbecc4c3374439932d6b8f11269ccdb7cc973ad7a50ae362db135a474dd';
const mockEvent: NostrEvent = {
  id: 'test-event-id',
  pubkey: mockPubkey,
  created_at: Math.floor(Date.now() / 1000),
  kind: 1,
  tags: [
    ['a', `34550:${mockPubkey}:nostr-developers-mbp9sz5o`],
  ],
  content: 'This is a test community post',
  sig: 'test-signature',
};

describe('CommunityPost', () => {
  it('renders clickable avatar and display name for top-level posts', () => {
    render(
      <TestApp>
        <CommunityPost
          event={mockEvent}
          communityPubkey={mockPubkey}
          communityIdentifier="nostr-developers-mbp9sz5o"
        />
      </TestApp>
    );

    // Calculate the expected npub
    const expectedNpub = nip19.npubEncode(mockPubkey);
    
    // Check that avatar link exists
    const avatarLinks = screen.getAllByRole('link');
    
    // Should have links to the author's profile
    const authorLinks = avatarLinks.filter(link => 
      link.getAttribute('href') === `/${expectedNpub}`
    );
    
    expect(authorLinks.length).toBeGreaterThan(0);
  });

  it('renders clickable avatar and display name for reply posts', () => {
    render(
      <TestApp>
        <CommunityPost
          event={mockEvent}
          communityPubkey={mockPubkey}
          communityIdentifier="nostr-developers-mbp9sz5o"
          isReply={true}
        />
      </TestApp>
    );

    // Calculate the expected npub
    const expectedNpub = nip19.npubEncode(mockPubkey);
    
    // Check that avatar link exists for replies too
    const avatarLinks = screen.getAllByRole('link');
    
    // Should have links to the author's profile
    const authorLinks = avatarLinks.filter(link => 
      link.getAttribute('href') === `/${expectedNpub}`
    );
    
    expect(authorLinks.length).toBeGreaterThan(0);
  });
});