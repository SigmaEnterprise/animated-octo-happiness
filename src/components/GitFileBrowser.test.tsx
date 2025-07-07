import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { TestApp } from '@/test/TestApp';
import { GitFileBrowser } from './GitFileBrowser';

describe('GitFileBrowser', () => {
  it('renders clone button when repository is not cloned', () => {
    render(
      <TestApp>
        <GitFileBrowser 
          repoId="test-repo" 
          cloneUrl="https://github.com/example/repo.git" 
        />
      </TestApp>
    );

    expect(screen.getByText('Repository Files')).toBeInTheDocument();
    expect(screen.getByText('Clone the repository to browse files')).toBeInTheDocument();
    expect(screen.getByText('Clone Repository')).toBeInTheDocument();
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