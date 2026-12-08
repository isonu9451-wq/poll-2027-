import { motion } from 'motion/react';
import type { RankedCandidate } from '../shared/pollLogic';
import { CandidateAvatar } from './CandidateAvatar';

interface RemainingCandidatesListProps {
  candidates: RankedCandidate[];
  pollOpen: boolean;
  onSelectCandidate: (candidate: RankedCandidate) => void;
  onVoteCandidate: (candidate: RankedCandidate) => void;
}

export function RemainingCandidatesList({
  candidates,
  pollOpen,
  onSelectCandidate,
  onVoteCandidate,
}: RemainingCandidatesListProps) {
  if (candidates.length === 0) {
    return null;
  }

  return (
    <section aria-label="Remaining UP Chief Minister Candidate" className="mt-4">
      <ul className="divide-y divide-[#C7C7C7]/20 border-y border-[#C7C7C7]/25">
        {candidates.map((candidate) => (
          <motion.li
            key={candidate.id}
            layout
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            data-testid={`candidate-banner-${candidate.id}`}
            className="py-4 px-2 sm:px-3 hover:bg-[#C7C7C7]/[0.05] transition-colors flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 sm:gap-5"
          >
            <div className="flex items-center gap-3 sm:gap-4 min-w-0 flex-1">
              <span className="px-2.5 py-1 rounded-sm border border-[#C7C7C7]/75 bg-[#C7C7C7]/15 text-xs sm:text-sm font-mono font-bold tracking-wider uppercase text-[#C7C7C7] tabular-nums shrink-0">
                Rank #{candidate.rank}
              </span>

              <button
                type="button"
                onClick={() => onSelectCandidate(candidate)}
                aria-label={`View profile for ${candidate.name}`}
                className="group rounded-full shrink-0 cursor-pointer"
              >
                <CandidateAvatar
                  src={candidate.photoUrl}
                  name={candidate.name}
                  sizeClass="w-12 h-12 sm:w-14 sm:h-14"
                  ringClass="border border-[#C7C7C7]/45"
                />
              </button>

              <div className="min-w-0 flex-1">
                <h3 className="font-display text-base sm:text-lg font-medium text-[#C7C7C7] truncate">
                  <button
                    type="button"
                    onClick={() => onSelectCandidate(candidate)}
                    className="hover:underline underline-offset-4 cursor-pointer text-left"
                  >
                    {candidate.name}
                  </button>
                </h3>
                <p className="text-xs sm:text-sm text-[#C7C7C7]/85 truncate">
                  {candidate.party}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4 sm:gap-6 ml-auto shrink-0">
              <div className="text-right font-mono tabular-nums min-w-[96px]">
                <div className="text-sm sm:text-base font-bold text-[#C7C7C7]">
                  {candidate.percentage.toFixed(1)}%
                </div>
                <div className="text-xs text-[#C7C7C7]/85">
                  {candidate.votes.toLocaleString('en-IN')}{' '}
                  {candidate.votes === 1 ? 'vote' : 'votes'}
                </div>
                <div
                  aria-hidden="true"
                  className="mt-1 ml-auto w-20 h-1 rounded-full bg-[#C7C7C7]/20 overflow-hidden"
                >
                  <div
                    className="h-full bg-[#C7C7C7] transition-all duration-500"
                    style={{
                      width: `${Math.min(100, Math.max(0, candidate.percentage))}%`,
                    }}
                  />
                </div>
              </div>

              <button
                type="button"
                disabled={!pollOpen}
                onClick={() => onVoteCandidate(candidate)}
                aria-label={`Vote for ${candidate.name}`}
                className={`min-h-[42px] px-5 py-2 rounded-md text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  pollOpen
                    ? 'border border-[#C7C7C7]/70 text-[#C7C7C7] hover:bg-[#C7C7C7] hover:text-[#252525] cursor-pointer'
                    : 'border border-[#C7C7C7]/25 text-[#C7C7C7]/50 cursor-not-allowed'
                }`}
              >
                {pollOpen ? 'Vote' : 'Closed'}
              </button>
            </div>
          </motion.li>
        ))}
      </ul>
    </section>
  );
}
