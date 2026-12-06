import { ArrowLeft, Share2, X } from 'lucide-react';
import { useEffect } from 'react';
import type { RankedCandidate } from '../shared/pollLogic';
import { CandidateAvatar } from './CandidateAvatar';

interface CandidateProfileModalProps {
  candidate: RankedCandidate | null;
  pollOpen: boolean;
  onClose: () => void;
  onVote: (candidate: RankedCandidate) => void;
  onShareCandidate: (candidate: RankedCandidate) => void;
}

export function CandidateProfileModal({
  candidate,
  pollOpen,
  onClose,
  onVote,
  onShareCandidate,
}: CandidateProfileModalProps) {
  useEffect(() => {
    if (!candidate) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [candidate, onClose]);

  if (!candidate) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="candidate-profile-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B0B0D]/95 md:bg-[#0B0B0D]/80 md:backdrop-blur-xs md:p-6 overflow-y-auto"
    >
      <div className="relative w-full min-h-screen md:min-h-0 md:max-w-3xl md:max-h-[90vh] overflow-y-auto bg-[#0B0B0D] md:border md:border-[#A6A9AD]/25 md:rounded-lg p-5 sm:p-8 pb-10 text-[#A6A9AD]">
        {/* Top bar inside profile view */}
        <div className="flex items-center justify-between gap-4 pb-5 border-b border-[#A6A9AD]/15">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#A6A9AD]/75 hover:text-[#A6A9AD] min-h-[40px] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 md:hidden" aria-hidden="true" />
            <span>Back to Leaderboard</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close candidate profile"
            className="hidden md:inline-flex items-center justify-center w-10 h-10 rounded-md border border-[#A6A9AD]/25 text-[#A6A9AD]/80 hover:text-[#A6A9AD] hover:border-[#A6A9AD]/50 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Profile Hero */}
        <div className="mt-6 flex flex-col sm:flex-row items-center sm:items-start gap-6 pb-6 border-b border-[#A6A9AD]/15">
          <CandidateAvatar
            src={candidate.photoUrl}
            name={candidate.name}
            sizeClass="w-32 h-32 sm:w-36 sm:h-36"
            ringClass="border-2 border-[#A6A9AD]/55"
          />

          <div className="flex-1 text-center sm:text-left">
            <div className="font-mono text-xs uppercase tracking-widest text-[#A6A9AD]/70 tabular-nums">
              Rank #{String(candidate.rank).padStart(2, '0')} ·{' '}
              {candidate.constituency || 'Uttar Pradesh'}
            </div>

            <h2
              id="candidate-profile-title"
              className="mt-1.5 font-display text-2xl sm:text-3xl font-semibold text-[#A6A9AD]"
            >
              {candidate.name}
            </h2>

            <p className="mt-1 text-sm sm:text-base text-[#A6A9AD]/80">
              {candidate.party}
            </p>

            {/* Live Stats Row */}
            <div className="mt-4 flex flex-wrap items-center justify-center sm:justify-start gap-6 text-sm font-mono tabular-nums">
              <div>
                <div className="text-xs text-[#A6A9AD]/60 uppercase">Share</div>
                <div className="text-lg font-semibold text-[#A6A9AD]">
                  {candidate.percentage.toFixed(1)}%
                </div>
              </div>
              <div className="h-8 w-px bg-[#A6A9AD]/15" aria-hidden="true" />
              <div>
                <div className="text-xs text-[#A6A9AD]/60 uppercase">Submitted Votes</div>
                <div className="text-lg font-semibold text-[#A6A9AD]">
                  {candidate.votes.toLocaleString('en-IN')}
                </div>
              </div>
              <div className="h-8 w-px bg-[#A6A9AD]/15" aria-hidden="true" />
              <div>
                <div className="text-xs text-[#A6A9AD]/60 uppercase">Standing</div>
                <div className="text-lg font-semibold text-[#A6A9AD]">
                  #{candidate.rank}
                </div>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-center sm:justify-start gap-3">
              <button
                type="button"
                disabled={!pollOpen}
                onClick={() => onVote(candidate)}
                className={`min-h-[44px] px-6 py-2.5 rounded-md text-sm font-semibold transition-colors whitespace-nowrap ${
                  pollOpen
                    ? 'bg-[#A6A9AD] text-[#0B0B0D] hover:bg-[#A6A9AD]/90 cursor-pointer'
                    : 'border border-[#A6A9AD]/20 text-[#A6A9AD]/40 cursor-not-allowed'
                }`}
              >
                {pollOpen ? `Vote for ${candidate.name}` : 'Voting Closed'}
              </button>

              <button
                type="button"
                onClick={() => onShareCandidate(candidate)}
                className="min-h-[44px] px-4 py-2.5 rounded-md border border-[#A6A9AD]/30 text-[#A6A9AD] text-sm font-medium hover:border-[#A6A9AD]/60 transition-colors inline-flex items-center gap-2 cursor-pointer"
              >
                <Share2 className="w-4 h-4" aria-hidden="true" />
                <span>Share Profile</span>
              </button>
            </div>
          </div>
        </div>

        {/* Profile Details */}
        <div className="mt-6 space-y-6 text-sm sm:text-base leading-relaxed">
          <div>
            <h3 className="text-xs font-mono uppercase tracking-widest text-[#A6A9AD]/65 mb-2">
              Short Biography
            </h3>
            <p className="text-[#A6A9AD]/90 max-w-prose">{candidate.shortBio}</p>
          </div>

          <div>
            <h3 className="text-xs font-mono uppercase tracking-widest text-[#A6A9AD]/65 mb-2">
              Political Background
            </h3>
            <p className="text-[#A6A9AD]/85 max-w-prose">
              {candidate.politicalBackground}
            </p>
          </div>

          {candidate.previousPositions.length > 0 && (
            <div>
              <h3 className="text-xs font-mono uppercase tracking-widest text-[#A6A9AD]/65 mb-2">
                Previous & Current Public Positions
              </h3>
              <ul className="space-y-2 border-t border-[#A6A9AD]/12 pt-3">
                {candidate.previousPositions.map((pos, idx) => (
                  <li key={idx} className="flex items-start gap-3 text-[#A6A9AD]/85">
                    <span className="font-mono text-xs text-[#A6A9AD]/50 mt-1 tabular-nums">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span>{pos}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {candidate.achievements.length > 0 && (
            <div>
              <h3 className="text-xs font-mono uppercase tracking-widest text-[#A6A9AD]/65 mb-2">
                Documented Public Record
              </h3>
              <ul className="space-y-2 border-t border-[#A6A9AD]/12 pt-3">
                {candidate.achievements.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-3 text-[#A6A9AD]/85">
                    <span className="font-mono text-xs text-[#A6A9AD]/50 mt-1">
                      —
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="pt-4 border-t border-[#A6A9AD]/12 text-xs text-[#A6A9AD]/55 space-y-1">
            <p>
              Public-choice profile note: Inclusion in this Uttar Pradesh 2027
              opinion poll does not indicate an official Chief Ministerial
              nomination by any political party.
            </p>
            {candidate.photoAttribution && (
              <p>Photograph source: {candidate.photoAttribution}</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
