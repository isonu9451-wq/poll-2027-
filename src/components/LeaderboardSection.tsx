import { ChevronRight } from 'lucide-react';
import type { CandidateId, Language } from '../config/candidates';
import type { Translations } from '../config/i18n';
import type { CandidateStanding } from '../shared/pollMath';
import { CandidateAvatar } from './CandidateAvatar';

interface LeaderboardSectionProps {
  standings: CandidateStanding[];
  lang: Language;
  t: Translations;
  sessionVotedCandidateId: CandidateId | null;
  onOpenProfile: (candidate: CandidateStanding) => void;
  onStartVote: (candidate: CandidateStanding) => void;
}

export function LeaderboardSection({
  standings,
  lang,
  t,
  sessionVotedCandidateId,
  onOpenProfile,
  onStartVote,
}: LeaderboardSectionProps) {
  if (standings.length === 0) return null;

  const first = standings[0];
  const secondThird = standings.slice(1, 3);
  const rest = standings.slice(3);

  const formatVotes = (n: number) => n.toLocaleString('en-IN');

  return (
    <section
      id="leaderboard"
      aria-label={t.menuLeaderboard}
      className="space-y-3"
    >
      {/* Rank #1 Hero Card */}
      {first && (
        <article
          data-testid={`candidate-card-${first.id}`}
          className="bg-white border border-[#E3E3E3] rounded-2xl p-6 text-center"
        >
          <div className="flex justify-center mb-4">
            <span className="inline-flex items-center px-3 py-1 rounded-full janmat-gradient text-white text-xs font-semibold tabular-nums">
              #1
            </span>
          </div>

          <div className="flex justify-center mb-4">
            <CandidateAvatar
              src={first.photoUrl}
              name={first.name[lang]}
              ringColor={first.ringColor}
              sizeClass="w-28 h-28"
              priority
            />
          </div>

          <h2 className="text-[22px] font-medium text-[#0D0D0D]">
            {first.name[lang]}
          </h2>
          <p className="mt-1 text-sm text-[#6B6B6B]">{first.party}</p>

          <div className="mt-4 flex items-baseline justify-center gap-2">
            <span className="text-[32px] leading-none font-semibold tracking-tight text-[#0D0D0D] tabular-nums">
              {first.percentage.toFixed(1)}%
            </span>
            <span className="text-sm text-[#6B6B6B] tabular-nums">
              ({formatVotes(first.totalVotes)} {t.votesWord})
            </span>
          </div>

          {sessionVotedCandidateId === first.id && (
            <p className="mt-2 text-xs font-medium text-[#12b76a]">
              {t.sessionVotedBadge}
            </p>
          )}

          <div className="mt-5 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => onOpenProfile(first)}
              className="min-h-[44px] px-4 rounded-xl bg-[#F7F7F7] hover:bg-[#EDEDED] border border-[#E3E3E3] text-[#0D0D0D] text-sm font-medium inline-flex items-center justify-center gap-1 cursor-pointer transition-colors"
            >
              <span>{t.profileBtn}</span>
              <ChevronRight className="w-4 h-4 text-[#6B6B6B]" />
            </button>
            <button
              type="button"
              onClick={() => onStartVote(first)}
              className="min-h-[44px] px-4 rounded-xl bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-sm font-medium inline-flex items-center justify-center cursor-pointer transition-colors"
            >
              {t.voteBtn}
            </button>
          </div>
        </article>
      )}

      {/* Ranks #2 & #3 2-Column Grid */}
      {secondThird.length > 0 && (
        <div className="grid grid-cols-2 gap-3">
          {secondThird.map((candidate) => (
            <article
              key={candidate.id}
              data-testid={`candidate-card-${candidate.id}`}
              className="bg-white border border-[#E3E3E3] rounded-2xl p-4 flex flex-col justify-between text-center"
            >
              <div>
                <div className="flex justify-center mb-3">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#F7F7F7] border border-[#E3E3E3] text-[#0D0D0D] text-xs font-semibold tabular-nums">
                    #{candidate.rank}
                  </span>
                </div>

                <div className="flex justify-center mb-3">
                  <CandidateAvatar
                    src={candidate.photoUrl}
                    name={candidate.name[lang]}
                    ringColor={candidate.ringColor}
                    sizeClass="w-16 h-16"
                    priority
                  />
                </div>

                <h2 className="text-[16px] font-medium text-[#0D0D0D] leading-snug">
                  {candidate.name[lang]}
                </h2>
                <p className="mt-1 text-xs text-[#6B6B6B] leading-snug min-h-[32px] flex items-center justify-center">
                  {candidate.party}
                </p>

                <div className="mt-2.5">
                  <div className="text-xl font-semibold text-[#0D0D0D] tabular-nums leading-tight">
                    {candidate.percentage.toFixed(1)}%
                  </div>
                  <div className="text-xs text-[#6B6B6B] tabular-nums mt-0.5">
                    {formatVotes(candidate.totalVotes)} {t.votesWord}
                  </div>
                </div>

                {sessionVotedCandidateId === candidate.id && (
                  <p className="mt-1.5 text-[11px] font-medium text-[#12b76a]">
                    {t.sessionVotedBadge}
                  </p>
                )}
              </div>

              <div className="mt-4 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => onStartVote(candidate)}
                  className="min-h-[44px] w-full px-3 rounded-xl bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-sm font-medium cursor-pointer transition-colors"
                >
                  {t.voteBtn}
                </button>
                <button
                  type="button"
                  onClick={() => onOpenProfile(candidate)}
                  className="min-h-[44px] w-full px-3 rounded-xl bg-[#F7F7F7] hover:bg-[#EDEDED] border border-[#E3E3E3] text-[#0D0D0D] text-xs font-medium inline-flex items-center justify-center gap-0.5 cursor-pointer transition-colors"
                >
                  <span>{t.profileBtn}</span>
                  <ChevronRight className="w-3.5 h-3.5 text-[#6B6B6B]" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Ranks #4–#6 Compact Horizontal Cards */}
      {rest.length > 0 && (
        <div className="space-y-2.5">
          {rest.map((candidate) => (
            <article
              key={candidate.id}
              data-testid={`candidate-card-${candidate.id}`}
              className="bg-white border border-[#E3E3E3] rounded-2xl p-4"
            >
              <div className="flex items-center gap-3">
                <span className="w-7 text-xs font-semibold text-[#6B6B6B] tabular-nums shrink-0">
                  #{candidate.rank}
                </span>

                <CandidateAvatar
                  src={candidate.photoUrl}
                  name={candidate.name[lang]}
                  ringColor={candidate.ringColor}
                  sizeClass="w-12 h-12"
                />

                <div className="min-w-0 flex-1">
                  <h2 className="text-[15px] font-medium text-[#0D0D0D] leading-snug truncate">
                    {candidate.name[lang]}
                  </h2>
                  <p className="text-xs text-[#6B6B6B] truncate">
                    {candidate.party}
                  </p>
                  {sessionVotedCandidateId === candidate.id && (
                    <p className="text-[11px] font-medium text-[#12b76a] mt-0.5">
                      {t.sessionVotedBadge}
                    </p>
                  )}
                </div>

                <div className="text-right shrink-0">
                  <div className="text-base font-semibold text-[#0D0D0D] tabular-nums">
                    {candidate.percentage.toFixed(1)}%
                  </div>
                  <div className="text-[11px] text-[#6B6B6B] tabular-nums">
                    {formatVotes(candidate.totalVotes)}
                  </div>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onOpenProfile(candidate)}
                  className="min-h-[44px] px-3 rounded-xl bg-[#F7F7F7] hover:bg-[#EDEDED] border border-[#E3E3E3] text-[#0D0D0D] text-xs font-medium inline-flex items-center justify-center gap-0.5 cursor-pointer transition-colors"
                >
                  <span>{t.profileBtn}</span>
                  <ChevronRight className="w-3.5 h-3.5 text-[#6B6B6B]" />
                </button>
                <button
                  type="button"
                  onClick={() => onStartVote(candidate)}
                  className="min-h-[44px] px-3 rounded-xl bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-sm font-medium cursor-pointer transition-colors"
                >
                  {t.voteBtn}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
