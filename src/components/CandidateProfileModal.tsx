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

function FormattedBioText({ text }: { text: string }) {
  const blocks = text
    .split(/\n+/)
    .map((b) => b.trim())
    .filter(Boolean);

  return (
    <div className="space-y-3">
      {blocks.map((block, idx) => {
        const boldMatch = /^\*\*(.+?)\*\*$/.exec(block);
        const markdownHeadingMatch = /^#{1,4}\s+(.+)$/.exec(block);
        const headingText = boldMatch?.[1] ?? markdownHeadingMatch?.[1];

        if (headingText) {
          return (
            <h4
              key={idx}
              className="pt-2 first:pt-0 text-sm sm:text-base font-bold text-[#C7C7C7]"
            >
              {headingText}
            </h4>
          );
        }

        return (
          <p
            key={idx}
            className="font-normal text-[#C7C7C7]/90 leading-relaxed max-w-prose"
          >
            {block}
          </p>
        );
      })}
    </div>
  );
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#252525]/95 md:bg-[#252525]/85 md:backdrop-blur-xs md:p-6 overflow-y-auto"
    >
      <div className="relative w-full min-h-screen md:min-h-0 md:max-w-3xl md:max-h-[90vh] overflow-y-auto bg-[#252525] md:border md:border-[#C7C7C7]/35 md:rounded-lg p-5 sm:p-8 pb-10 text-[#C7C7C7]">
        {/* Top bar inside profile view */}
        <div className="flex items-center justify-between gap-4 pb-5 border-b border-[#C7C7C7]/25">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#C7C7C7]/85 hover:text-[#C7C7C7] min-h-[40px] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 md:hidden" aria-hidden="true" />
            <span>Back to Leaderboard</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close candidate profile"
            className="hidden md:inline-flex items-center justify-center w-10 h-10 rounded-md border border-[#C7C7C7]/35 text-[#C7C7C7]/85 hover:text-[#C7C7C7] hover:border-[#C7C7C7]/60 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Profile Hero */}
        <div className="mt-6 flex flex-col sm:flex-row items-center sm:items-start gap-6 pb-6 border-b border-[#C7C7C7]/25">
          <CandidateAvatar
            src={candidate.photoUrl}
            name={candidate.name}
            sizeClass="w-32 h-32 sm:w-36 sm:h-36"
            ringClass="border-2 border-[#C7C7C7]/65"
          />

          <div className="flex-1 text-center sm:text-left">
            <div className="font-mono text-xs uppercase tracking-widest text-[#C7C7C7]/85 tabular-nums">
              Rank #{String(candidate.rank).padStart(2, '0')} ·{' '}
              {candidate.constituency || 'Uttar Pradesh'}
            </div>

            <h2
              id="candidate-profile-title"
              className="mt-1.5 font-display text-2xl sm:text-3xl font-semibold text-[#C7C7C7]"
            >
              {candidate.name}
            </h2>

            <p className="mt-1 text-sm sm:text-base text-[#C7C7C7]/90">
              {candidate.party}
            </p>

            {/* Live Stats Row */}
            <div className="mt-4 flex flex-wrap items-center justify-center sm:justify-start gap-6 text-sm font-mono tabular-nums">
              <div>
                <div className="text-xs text-[#C7C7C7]/80 uppercase">Share</div>
                <div className="text-lg font-semibold text-[#C7C7C7]">
                  {candidate.percentage.toFixed(1)}%
                </div>
              </div>
              <div className="h-8 w-px bg-[#C7C7C7]/25" aria-hidden="true" />
              <div>
                <div className="text-xs text-[#C7C7C7]/80 uppercase">Submitted Votes</div>
                <div className="text-lg font-semibold text-[#C7C7C7]">
                  {candidate.votes.toLocaleString('en-IN')}
                </div>
              </div>
              <div className="h-8 w-px bg-[#C7C7C7]/25" aria-hidden="true" />
              <div>
                <div className="text-xs text-[#C7C7C7]/80 uppercase">Standing</div>
                <div className="text-lg font-semibold text-[#C7C7C7]">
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
                    ? 'bg-[#C7C7C7] text-[#252525] hover:bg-[#C7C7C7]/90 cursor-pointer'
                    : 'border border-[#C7C7C7]/25 text-[#C7C7C7]/50 cursor-not-allowed'
                }`}
              >
                {pollOpen ? `Vote for ${candidate.name}` : 'Voting Closed'}
              </button>

              <button
                type="button"
                onClick={() => onShareCandidate(candidate)}
                className="min-h-[44px] px-4 py-2.5 rounded-md border border-[#C7C7C7]/40 text-[#C7C7C7] text-sm font-medium hover:border-[#C7C7C7]/70 transition-colors inline-flex items-center gap-2 cursor-pointer"
              >
                <Share2 className="w-4 h-4" aria-hidden="true" />
                <span>Share Profile</span>
              </button>
            </div>
          </div>
        </div>

        {/* Profile Details */}
        <div className="mt-7 space-y-8 text-sm sm:text-base leading-relaxed">
          <section>
            <h3 className="text-sm sm:text-base font-bold uppercase tracking-wider text-[#C7C7C7] pb-2 mb-3.5 border-b border-[#C7C7C7]/25">
              Short Biography
            </h3>
            <FormattedBioText text={candidate.shortBio} />
          </section>

          <section>
            <h3 className="text-sm sm:text-base font-bold uppercase tracking-wider text-[#C7C7C7] pb-2 mb-3.5 border-b border-[#C7C7C7]/25">
              Political Background
            </h3>
            <FormattedBioText text={candidate.politicalBackground} />
          </section>

          {candidate.previousPositions.length > 0 && (
            <section>
              <h3 className="text-sm sm:text-base font-bold uppercase tracking-wider text-[#C7C7C7] pb-2 mb-3.5 border-b border-[#C7C7C7]/25">
                Previous &amp; Current Public Positions
              </h3>
              <ul className="space-y-2.5">
                {candidate.previousPositions.map((pos, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-3 font-normal text-[#C7C7C7]/90 leading-relaxed"
                  >
                    <span className="font-mono text-xs text-[#C7C7C7]/75 mt-1.5 tabular-nums">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span>{pos}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {candidate.achievements.length > 0 && (
            <section>
              <h3 className="text-sm sm:text-base font-bold uppercase tracking-wider text-[#C7C7C7] pb-2 mb-3.5 border-b border-[#C7C7C7]/25">
                Documented Public Record
              </h3>
              <ul className="space-y-2.5">
                {candidate.achievements.map((item, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-3 font-normal text-[#C7C7C7]/90 leading-relaxed"
                  >
                    <span className="font-mono text-xs text-[#C7C7C7]/75 mt-1">
                      —
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <div className="pt-4 border-t border-[#C7C7C7]/20 text-xs text-[#C7C7C7]/80 space-y-1">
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
