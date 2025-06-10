import { useComments } from '@/hooks/useComments';

// Backward compatibility wrapper for useComments
export function useNipComments(naddr: string) {
  return useComments(naddr);
}