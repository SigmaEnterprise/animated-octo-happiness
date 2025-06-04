import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TestApp } from '@/test/TestApp';
import NipPage from './NipPage';

// Mock the hooks
vi.mock('@/hooks/useCurrentUser', () => ({
  useCurrentUser: () => ({
    user: {
      pubkey: 'c'.repeat(64), // Valid 64-character hex string
      signer: {},
    },
  }),
}));

vi.mock('@/hooks/useCustomNip', () => ({
  useCustomNip: (naddr: string) => {
    if (naddr === 'test-naddr-official-fork') {
      return {
        data: {
          kind: 30817,
          pubkey: 'a'.repeat(64),
          content: 'Custom NIP content forked from official',
          created_at: 1234567890,
          tags: [
            ['d', 'test-official-fork'],
            ['title', 'Test Official Fork NIP'],
            ['k', '1000'],
            ['i', 'https://github.com/nostr-protocol/nips/blob/master/01.md', 'fork'],
          ],
        },
        isLoading: false,
        error: null,
      };
    }
    return {
      data: {
        kind: 30817,
        pubkey: 'a'.repeat(64), // Valid 64-character hex string
        content: 'Custom NIP content',
        created_at: 1234567890,
        tags: [
          ['d', 'test-nip'],
          ['title', 'Test Custom NIP'],
          ['k', '1000'],
          ['a', '30817:' + 'b'.repeat(64) + ':source-identifier', '', 'fork'],
        ],
      },
      isLoading: false,
      error: null,
    };
  },
}));

vi.mock('@/hooks/useOfficialNip', () => ({
  useOfficialNip: () => ({
    data: {
      content: 'Official NIP content',
      nipNumber: '01',
    },
    isLoading: false,
    error: null,
  }),
}));

vi.mock('@/components/OfficialNipCommentsSection', () => ({
  OfficialNipCommentsSection: ({ nipNumber }: { nipNumber: string }) => (
    <div data-testid="official-nip-comments">Comments for NIP {nipNumber}</div>
  ),
}));

vi.mock('@/hooks/useAuthor', () => ({
  useAuthor: () => ({
    data: {
      metadata: {
        name: 'Test Author',
        picture: 'https://example.com/avatar.jpg',
      },
    },
  }),
}));

// Mock react-router-dom
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    Link: ({ children, to }: { children: React.ReactNode; to: string }) => (
      <a href={to}>{children}</a>
    ),
  };
});



describe('NipPage', () => {
  it('renders official NIP with GitHub link, fork button, and download button', () => {
    render(
      <TestApp>
        <NipPage nipId="01" isOfficialNip={true} />
      </TestApp>
    );

    expect(screen.getByText('NIP-01')).toBeInTheDocument();
    expect(screen.getByText('View on GitHub')).toBeInTheDocument();
    expect(screen.getByText('Fork NIP')).toBeInTheDocument();
    expect(screen.getByText('Download NIP')).toBeInTheDocument();
    expect(screen.getByText('Official Protocol')).toBeInTheDocument();
    expect(screen.getByTestId('official-nip-comments')).toBeInTheDocument();
    expect(screen.getByText('Comments for NIP 01')).toBeInTheDocument();
  });

  it('renders custom NIP with fork badge when forked', () => {
    render(
      <TestApp>
        <NipPage nipId="test-naddr" isOfficialNip={false} />
      </TestApp>
    );

    expect(screen.getByRole('heading', { name: 'Test Custom NIP' })).toBeInTheDocument();
    // Look for the fork badge specifically by checking for multiple Fork texts
    const forkTexts = screen.getAllByText('Fork');
    expect(forkTexts.length).toBeGreaterThan(0);
    expect(screen.getByText('Custom Protocol')).toBeInTheDocument();
  });

  it('shows fork information for forked NIPs', () => {
    render(
      <TestApp>
        <NipPage nipId="test-naddr" isOfficialNip={false} />
      </TestApp>
    );

    expect(screen.getByText('Fork of')).toBeInTheDocument();
  });

  it('includes fork option in dropdown menu for custom NIPs', () => {
    render(
      <TestApp>
        <NipPage nipId="test-naddr" isOfficialNip={false} />
      </TestApp>
    );

    // The fork option should be in the dropdown menu
    const forkLinks = screen.getAllByText('Fork NIP');
    expect(forkLinks.length).toBeGreaterThan(0);
  });

  it('shows official fork information for NIPs forked from official NIPs', () => {
    render(
      <TestApp>
        <NipPage nipId="test-naddr-official-fork" isOfficialNip={false} />
      </TestApp>
    );

    expect(screen.getByRole('heading', { name: 'Test Official Fork NIP' })).toBeInTheDocument();
    expect(screen.getByText('Fork of')).toBeInTheDocument();
    expect(screen.getByText('NIP-01')).toBeInTheDocument();
  });

  it('includes download option in dropdown menu for custom NIPs', async () => {
    const user = userEvent.setup();
    
    render(
      <TestApp>
        <NipPage nipId="test-naddr" isOfficialNip={false} />
      </TestApp>
    );

    // Find the dropdown trigger by looking for the MoreVertical icon
    const dropdownTrigger = screen.getByRole('button', { 
      expanded: false 
    });
    await user.click(dropdownTrigger);

    // Check that download option is present
    expect(screen.getByText('Download NIP')).toBeInTheDocument();
  });

  it('download button is clickable for official NIPs', () => {
    render(
      <TestApp>
        <NipPage nipId="01" isOfficialNip={true} />
      </TestApp>
    );

    // Find and click the download button
    const downloadButton = screen.getByText('Download NIP');
    expect(downloadButton).toBeInTheDocument();
    
    // The button should be clickable (not disabled)
    expect(downloadButton.closest('button')).not.toBeDisabled();
  });
});