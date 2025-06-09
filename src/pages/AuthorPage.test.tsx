import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { TestApp } from '@/test/TestApp';
import AuthorPage from './AuthorPage';

// Mock the router params with a valid npub
const mockParams = { nip19: 'npub1sg6plzptd64u62a878hep2kev88swjh3tw00gjsfl8f237lmu63q0uf63m' };

// Mock useParams
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useParams: () => mockParams,
  };
});

describe('AuthorPage', () => {
  it('should be a React component', () => {
    expect(typeof AuthorPage).toBe('function');
  });

  it('renders Apps section', () => {
    render(
      <TestApp>
        <AuthorPage />
      </TestApp>
    );

    // Check that the Apps section heading is present
    expect(screen.getByText('Apps')).toBeInTheDocument();
  });
});