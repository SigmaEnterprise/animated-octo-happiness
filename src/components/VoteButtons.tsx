import { ThumbsUp, ThumbsDown, Shield } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { NostrEvent } from '@/types/nostr';
import { useVoteOnNip } from '@/hooks/useVoteOnNip';
import { useNipVotes } from '@/hooks/useNipVotes';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

interface VoteButtonsProps {
  event?: NostrEvent;
  nipNumber?: string; // for official NIPs (non-native), use kind-17 with NIP-73 k/i tags
  className?: string;
  compact?: boolean;
}

function formatCount(n: number): string {
  // Show with 1 decimal, trim trailing .0
  // const s = (Math.round(n * 10) / 10).toFixed(1);
  // return s.endsWith('.0') ? s.slice(0, -2) : s;
  return n.toString();
}

// function formatScore(n: number): string {
//   const s = (Math.round(n * 10) / 10).toFixed(1);
//   return s.endsWith('.0') ? s.slice(0, -2) : s;
// }

export function VoteButtons({ event, nipNumber, className, compact = false }: VoteButtonsProps) {
  const { user } = useCurrentUser();
  const nipNum = typeof nipNumber === 'string' ? Number(nipNumber) : undefined;
  const target = event ?? (Number.isFinite(nipNum) ? (nipNum as number) : undefined);
  const { data: votes, isLoading } = useNipVotes(target);
  const { mutate: vote, isPending } = useVoteOnNip();

  const up = votes?.upVoters.length ?? 0;
  const down = votes?.downVoters.length ?? 0;
  // const score = (votes?.upCount ?? 0) + (votes?.downCount ?? 0);
  const pending = isLoading || !votes;
  const scoreDisplay = pending ? '—' : votes?.score ?? 0; //formatScore((votes?.upCount ?? 0) - (votes?.downCount ?? 0));
  const upDisplay = pending ? '—' : formatCount(up);
  const downDisplay = pending ? '—' : formatCount(down);

  const myPub = user?.pubkey;
  const isUpvoter = !!myPub && !!votes?.upVoters?.includes(myPub);
  const isDownvoter = !!myPub && !!votes?.downVoters?.includes(myPub);
  const canVote = !!user && !isPending && !pending && !isUpvoter && !isDownvoter;

  return (
    <div className={`flex items-center gap-2 ${className ?? ''}`}>
      <TooltipProvider>

      {/* Compact view: only show score + icon */}
      {!compact && (
        <>
          <Button
            variant="ghost"
            size="sm"
            disabled={!canVote}
            onClick={() => vote({ event, nipNumber, vote: '+' })}
            className="flex items-center gap-1.5"
            aria-label="Upvote"
            title="Upvote"
          >
            <Tooltip>
              <TooltipTrigger asChild>
                <span className="relative inline-flex">
                  <ThumbsUp className={`h-6 w-6 ${isUpvoter ? 'text-accent' : ''}`} />
                </span>
              </TooltipTrigger>
              <TooltipContent>
                <p>Up Vote this NIP</p>
              </TooltipContent>
            </Tooltip>
            <span className="text-sm font-medium">{upDisplay}</span>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            disabled={!canVote}
            onClick={() => vote({ event, nipNumber, vote: '-' })}
            className="flex items-center gap-1.5"
            aria-label="Downvote"
            title="Downvote"
          >
            <Tooltip>
              <TooltipTrigger asChild>
                <span className="relative inline-flex">
                  <ThumbsDown className={`h-6 w-6 ${isDownvoter ? 'text-accent' : ''}`} />
                </span>
              </TooltipTrigger>
              <TooltipContent>
                <p>Down Vote this NIP</p>
              </TooltipContent>
            </Tooltip>
            <span className="text-sm font-medium">{downDisplay}</span>
          </Button>
          {/* <span className="text-xs text-muted-foreground">of {totalInt}</span> */}
        </>
      )}
      {/* Display total in all views */}
      <Tooltip>
        <TooltipTrigger asChild>
          <span className="relative inline-flex h-6 w-6" aria-label="Score">
            <Shield className="h-6 w-6 text-muted-foreground" />
            <span className="absolute inset-0 flex items-center justify-center text-[12px] font-semibold leading-none">
              {scoreDisplay}
            </span>
          </span>
        </TooltipTrigger>
        <TooltipContent>
          <p>Votes from your Web of Trust</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  </div>
);
}
