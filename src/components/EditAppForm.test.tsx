import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { TestApp } from '@/test/TestApp';
import { EditAppForm } from './EditAppForm';
import type { AppInfo } from '@/hooks/useApps';

// Mock react-router-dom
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => vi.fn(),
  };
});

// Mock useCurrentUser to return a logged-in user
vi.mock('@/hooks/useCurrentUser', () => ({
  useCurrentUser: () => ({
    user: { pubkey: 'test-pubkey', signer: {} },
  }),
}));

const mockApp: AppInfo = {
  id: 'test-id',
  pubkey: 'test-pubkey',
  name: 'Test App',
  about: 'A test application',
  picture: 'https://example.com/icon.png',
  website: 'https://example.com',
  supportedKinds: [1, 6],
  webHandlers: [{ url: 'https://example.com/<bech32>' }],
  iosHandlers: ['testapp://<bech32>'],
  androidHandlers: ['intent://<bech32>#Intent;scheme=testapp;end'],
  tags: ['social', 'messaging'],
  createdAt: Date.now(),
  dTag: 'test-dtag',
};

describe('EditAppForm', () => {
  it('renders form with app data populated', () => {
    render(
      <TestApp>
        <EditAppForm app={mockApp} naddr="naddr1test123" />
      </TestApp>
    );

    expect(screen.getByText('Edit App')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Test App')).toBeInTheDocument();
    expect(screen.getByDisplayValue('A test application')).toBeInTheDocument();
    expect(screen.getByDisplayValue('https://example.com/icon.png')).toBeInTheDocument();
    expect(screen.getByDisplayValue('https://example.com')).toBeInTheDocument();
  });

  it('renders delete button', () => {
    render(
      <TestApp>
        <EditAppForm app={mockApp} naddr="naddr1test123" />
      </TestApp>
    );

    expect(screen.getByText('Delete App')).toBeInTheDocument();
  });
});