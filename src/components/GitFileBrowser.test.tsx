import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { TestApp } from '@/test/TestApp';
import { GitFileBrowser } from './GitFileBrowser';

describe('GitFileBrowser', () => {
  it('automatically starts cloning when repository is not cloned', () => {
    render(
      <TestApp>
        <GitFileBrowser
          repoId="test-repo"
          cloneUrl="https://github.com/example/repo.git"
        />
      </TestApp>
    );

    expect(screen.getByText('Repository Files')).toBeInTheDocument();
    expect(screen.getByText('Cloning repository...')).toBeInTheDocument();
    expect(screen.getByText('0%')).toBeInTheDocument();
  });

  it('shows message when no clone URL is provided', () => {
    render(
      <TestApp>
        <GitFileBrowser repoId="test-repo" />
      </TestApp>
    );

    expect(screen.getByText('No clone URL available for this repository')).toBeInTheDocument();
  });
});