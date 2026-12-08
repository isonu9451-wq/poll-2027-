import { motion } from 'motion/react';
import type { RankedCandidate } from '../shared/pollLogic';
import { CandidateAvatar } from './CandidateAvatar';

interface TopThreeLeaderboardProps {
  topThree: RankedCandidate[];
  pollOpen: boolean;
  onSelectCandidate: (candidate: RankedCandidate) => void;
  onVoteCandidate: (candidate: RankedCandidate) => void;
}

export function TopThreeLeaderboard({
  topThree,
  pollOpen,
  onSelectCandidate,
  onVoteCandidate,
}: TopThreeLeaderboardProps) {
  if (topThree.length === 0) {
    return null;
  }

  const rank1 = topThree[0];
  const rank2 = topThree[1];
  const rank3 = topThree[2];

  const renderPodiumSpot = (
    candidate: RankedCandidate,
    tier: 'first' | 'second' | 'third',
  ) => {
    const isFirst = tier === 'first';
    const avatarSize = isFirst
      ? 'w-40 h-40 sm:w-48 sm:h-48 lg:w-56 lg:h-56'
      : 'w-28 h-28 sm:w-36 sm:h-36 lg:w-44 lg:h-44';
    const ringClass = isFirst
      ? 'border-2 border-[#C7C7C7]'
      : 'border border-[#C7C7C7]/55';

    const gridPositionClass = isFirst
      ? 'col-span-2 md:col-span-1 md:order-2 md:-translate-y-4'
      : tier === 'second'
        ? 'col-span-1 md:order-1'
        : 'col-span-1 md:order-3';

    const rankLabelClass = isFirst
      ? 'bg-[#C7C7C7] text-[#252525] border border-[#C7C7C7] px-3.5 py-1 rounded-sm text-sm sm:text-base font-mono font-bold tracking-[0.14em] uppercase tabular-nums'
      : 'bg-[#C7C7C7]/15 text-[#C7C7C7] border border-[#C7C7C7]/75 px-3 py-1 rounded-sm text-sm sm:text-base font-mono font-bold tracking-[0.12em] uppercase tabular-nums';

    return (
      <motion.div
        key={candidate.id}
        layout
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        data-testid={`leaderboard-rank-${candidate.rank}`}
        className={`flex flex-col items-center text-center ${gridPositionClass}`}
      >
        <div className={`mb-2.5 sm:mb-3 ${rankLabelClass}`}>
          Rank #{candidate.rank}
        </div>

        <button
          type="button"
          onClick={() => onSelectCandidate(candidate)}
          aria-label={`View profile for ${candidate.name}`}
          className="group relative rounded-full focus-visible:outline-2 focus-visible:outline-[#C7C7C7] cursor-pointer"
        >
          <CandidateAvatar
            src={candidate.photoUrl}
            name={candidate.name}
            sizeClass={avatarSize}
            ringClass={ringClass}
          />
        </button>

        <div className="mt-3 sm:mt-4 w-full max-w-[260px]">
          <h2 className="font-display text-lg sm:text-xl lg:text-2xl font-semibold text-[#C7C7C7] leading-snug">
            <button
              type="button"
              onClick={() => onSelectCandidate(candidate)}
              className="hover:underline underline-offset-4 cursor-pointer"
            >
              {candidate.name}
            </button>
          </h2>
          <p className="mt-0.5 text-xs sm:text-sm text-[#C7C7C7]/85 leading-snug">
            {candidate.party}
          </p>

          <div className="mt-2.5 flex items-center justify-center gap-2 font-mono text-xs sm:text-sm text-[#C7C7C7] tabular-nums">
            <span className="text-sm sm:text-base font-bold text-[#C7C7C7]">
              {candidate.percentage.toFixed(1)}%
            </span>
            <span aria-hidden="true" className="text-[#C7C7C7]/45">
              ·
            </span>
            <span className="text-[#C7C7C7]/90">
              {candidate.votes.toLocaleString('en-IN')}{' '}
              {candidate.votes === 1 ? 'vote' : 'votes'}
            </span>
          </div>

          {/* Crisp Share Indicator */}
          <div
            aria-hidden="true"
            className="mt-1.5 mx-auto w-36 sm:w-44 h-1.5 rounded-full bg-[#C7C7C7]/20 overflow-hidden"
          >
            <div
              className="h-full bg-[#C7C7C7] transition-all duration-500"
              style={{ width: `${Math.min(100, Math.max(0, candidate.percentage))}%` }}
            />
          </div>
        </div>

        <button
          type="button"
          disabled={!pollOpen}
          onClick={() => onVoteCandidate(candidate)}
          aria-label={`Vote for ${candidate.name}`}
          className={`mt-3.5 min-h-[44px] px-7 py-2.5 rounded-md text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
            pollOpen
              ? isFirst
                ? 'bg-[#C7C7C7] text-[#252525] hover:bg-[#C7C7C7]/90 cursor-pointer'
                : 'border border-[#C7C7C7]/70 text-[#C7C7C7] hover:bg-[#C7C7C7] hover:text-[#252525] cursor-pointer'
              : 'border border-[#C7C7C7]/25 text-[#C7C7C7]/50 cursor-not-allowed'
          }`}
        >
          {pollOpen ? 'Vote' : 'Poll Closed'}
        </button>
      </motion.div>
    );
  };

  return (
    <section
      aria-label="Top Three Candidates Circular Leaderboard"
      className="pt-5 pb-6 sm:pt-8 sm:pb-10"
    >
      <div className="grid grid-cols-2 md:grid-cols-3 gap-x-4 gap-y-6 md:gap-8 items-end">
        {rank1 && renderPodiumSpot(rank1, 'first')}
        {rank2 && renderPodiumSpot(rank2, 'second')}
        {rank3 && renderPodiumSpot(rank3, 'third')}
      </div>
    </section>
  );
}
