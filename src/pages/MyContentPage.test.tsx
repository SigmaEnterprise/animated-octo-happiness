import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { TestApp } from '@/test/TestApp';
import MyContentPage from './MyContentPage';

describe('MyContentPage', () => {
  it('renders login prompt when user is not logged in', () => {
    render(
      <TestApp>
        <MyContentPage />
      </TestApp>
    );

    expect(screen.getByRole('heading', { name: 'My Content' })).toBeInTheDocument();
    expect(screen.getByText('Please log in to view your content.')).toBeInTheDocument();
  });

  it('renders page structure correctly', () => {
    render(
      <TestApp>
        <MyContentPage />
      </TestApp>
    );

    expect(screen.getByRole('heading', { name: 'My Content' })).toBeInTheDocument();
    expect(screen.getByText('View and manage your custom NIPs and submitted applications.')).toBeInTheDocument();
  });
});