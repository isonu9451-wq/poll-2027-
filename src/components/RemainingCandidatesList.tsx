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
    <section aria-label="Other Public Choice Candidates" className="mt-6">
      <div className="flex items-center justify-between pb-3 border-b border-[#A6A9AD]/15">
        <h2 className="text-xs font-mono uppercase tracking-widest text-[#A6A9AD]/70">
          Other Contenders
        </h2>
        <span className="text-xs font-mono text-[#A6A9AD]/60 tabular-nums">
          {candidates.length} {candidates.length === 1 ? 'candidate' : 'candidates'}
        </span>
      </div>

      <ul className="divide-y divide-[#A6A9AD]/12 border-b border-[#A6A9AD]/15">
        {candidates.map((candidate) => (
          <motion.li
            key={candidate.id}
            layout
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            data-testid={`candidate-banner-${candidate.id}`}
            className="py-3.5 sm:py-4 px-2 sm:px-3 hover:bg-[#A6A9AD]/[0.03] transition-colors flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 sm:gap-5"
          >
            <div className="flex items-center gap-3 sm:gap-4 min-w-0 flex-1">
              <span className="w-7 text-xs font-mono text-[#A6A9AD]/60 tabular-nums shrink-0">
                #{String(candidate.rank).padStart(2, '0')}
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
                  ringClass="border border-[#A6A9AD]/30"
                />
              </button>

              <div className="min-w-0 flex-1">
                <h3 className="font-display text-base sm:text-lg font-medium text-[#A6A9AD] truncate">
                  <button
                    type="button"
                    onClick={() => onSelectCandidate(candidate)}
                    className="hover:underline underline-offset-4 cursor-pointer text-left"
                  >
                    {candidate.name}
                  </button>
                </h3>
                <p className="text-xs sm:text-sm text-[#A6A9AD]/70 truncate">
                  {candidate.party}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4 sm:gap-6 ml-auto shrink-0">
              <div className="text-right font-mono tabular-nums">
                <div className="text-sm sm:text-base font-semibold text-[#A6A9AD]">
                  {candidate.percentage.toFixed(1)}%
                </div>
                <div className="text-xs text-[#A6A9AD]/60">
                  {candidate.votes.toLocaleString('en-IN')}{' '}
                  {candidate.votes === 1 ? 'vote' : 'votes'}
                </div>
              </div>

              <button
                type="button"
                disabled={!pollOpen}
                onClick={() => onVoteCandidate(candidate)}
                aria-label={`Vote for ${candidate.name}`}
                className={`min-h-[42px] px-5 py-2 rounded-md text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  pollOpen
                    ? 'border border-[#A6A9AD]/55 text-[#A6A9AD] hover:bg-[#A6A9AD] hover:text-[#0B0B0D] cursor-pointer'
                    : 'border border-[#A6A9AD]/20 text-[#A6A9AD]/40 cursor-not-allowed'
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
