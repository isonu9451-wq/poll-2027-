import type { CandidateId, Language } from '../config/candidates';
import type { Translations } from '../config/i18n';
import type { CandidateStanding } from '../shared/pollMath';
import { AdSenseBanner } from './AdSenseBanner';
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

  const leader = standings[0];
  const runnersUp = standings.slice(1, 3);
  const rest = standings.slice(3);
  const leaderVotedHere = sessionVotedCandidateId === leader.id;

  const formatVotes = (n: number) => n.toLocaleString('en-IN');

  return (
    <section
      id="leaderboard"
      aria-label={t.menuLeaderboard}
      className="space-y-8 sm:space-y-10"
    >
      {/* 1. Featured #1 Ranked Candidate (~75% desktop content width, compact on mobile) */}
      <div>
        <article
          data-testid={`candidate-card-${leader.id}`}
          className="w-full md:w-[76%] max-w-[660px] mx-auto bg-[#EFEBE2] border border-[#CFC8BA] border-t-2 border-t-[#B49A70] rounded-sm px-4 py-4 sm:px-7 sm:py-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 sm:gap-6"
        >
          <button
            type="button"
            onClick={() => onOpenProfile(leader)}
            aria-label={`${leader.name[lang]} · ${t.profileBtn}`}
            className="group flex items-center gap-4 sm:gap-5 min-w-0 flex-1 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#596B50] focus-visible:ring-offset-4 focus-visible:ring-offset-[#EFEBE2] rounded-sm"
          >
            <span className="shrink-0 transition-transform duration-300 group-hover:scale-[1.03] group-active:scale-[0.98]">
              <CandidateAvatar
                src={leader.photoUrl}
                name={leader.name[lang]}
                sizeClass="w-20 h-20 sm:w-24 sm:h-24"
                featured
                priority
              />
            </span>

            <span className="min-w-0 block space-y-1">
              <span className="inline-flex items-center gap-1.5 text-[10px] sm:text-[11px] font-medium uppercase tracking-[0.18em] text-[#7F663C]">
                <span className="font-editorial italic text-sm normal-case tracking-normal font-semibold">
                  01
                </span>
                <span aria-hidden="true">·</span>
                <span>{lang === 'hi' ? 'शीर्ष स्थान' : 'Leading'}</span>
              </span>

              <h2 className="font-editorial text-[22px] sm:text-[27px] font-medium text-[#292B25] group-hover:text-[#596B50] transition-colors duration-200 leading-tight">
                {leader.name[lang]}
              </h2>

              <span className="block text-[11px] sm:text-xs font-medium uppercase tracking-[0.12em] text-[#596B50] truncate">
                {leader.party}
              </span>

              {leaderVotedHere && (
                <span className="block text-[11px] font-medium text-[#596B50]">
                  {t.sessionVotedBadge}
                </span>
              )}
            </span>
          </button>

          <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-3 shrink-0 pt-3 sm:pt-0 border-t sm:border-t-0 sm:border-l border-[#D9D3C7] sm:pl-6 w-full sm:w-auto">
            <div className="text-left sm:text-right tabular-nums">
              <div className="text-[24px] sm:text-[29px] font-medium text-[#292B25] tracking-[-0.02em] leading-none">
                {leader.percentage.toFixed(1)}%
              </div>
              <div className="mt-1 text-[11px] sm:text-xs text-[#54564D]">
                {formatVotes(leader.totalVotes)} {t.votesWord}
              </div>
            </div>

            <button
              type="button"
              onClick={() => onStartVote(leader)}
              className="min-h-[44px] px-6 sm:min-w-[128px] rounded-sm bg-[#292B25] hover:bg-[#1B1D19] text-[#E9E4D9] border border-[#292B25] hover:border-[#B49A70] text-[11px] sm:text-xs font-medium uppercase tracking-[0.16em] inline-flex items-center justify-center cursor-pointer transition-all duration-200 active:scale-[0.98]"
            >
              {t.voteBtn}
            </button>
          </div>
        </article>
      </div>

      {/* 2. Top #2 & #3 — Separate, Visually Distinct Side-by-Side Section */}
      {runnersUp.length > 0 && (
        <div
          aria-label={lang === 'hi' ? 'प्रमुख दावेदार' : 'Leading Contenders'}
          className="pt-2 pb-8 sm:pb-10 border-b border-[#CFC8BA]"
        >
          <div className="pb-3.5 flex items-center justify-between text-[10px] uppercase tracking-[0.2em] text-[#54564D]">
            <span>{lang === 'hi' ? 'शीर्ष दावेदार' : 'Leading Contenders'}</span>
            <span className="tabular-nums">02 — 0{1 + runnersUp.length}</span>
          </div>

          <div className="grid grid-cols-2 items-stretch gap-3 sm:gap-5">
            {runnersUp.map((candidate) => {
              const votedHere = sessionVotedCandidateId === candidate.id;
              const numeral = `0${candidate.rank}`;

              return (
                <article
                  key={candidate.id}
                  data-testid={`candidate-card-${candidate.id}`}
                  className="bg-[#EFEBE2]/65 border border-[#CFC8BA] rounded-sm px-3 py-4 sm:px-6 sm:py-5 flex flex-col items-center text-center min-w-0"
                >
                  <span className="font-editorial italic text-xs sm:text-sm text-[#596B50] tabular-nums mb-2.5">
                    {numeral}
                  </span>

                  <button
                    type="button"
                    onClick={() => onOpenProfile(candidate)}
                    aria-label={`${candidate.name[lang]} · ${t.profileBtn}`}
                    className="group flex flex-col items-center max-w-full min-w-[44px] min-h-[44px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#596B50] focus-visible:ring-offset-2 focus-visible:ring-offset-[#EFEBE2] rounded-sm"
                  >
                    <span className="transition-transform duration-300 group-hover:scale-[1.03] group-active:scale-[0.98]">
                      <CandidateAvatar
                        src={candidate.photoUrl}
                        name={candidate.name[lang]}
                        sizeClass="w-16 h-16 sm:w-20 sm:h-20"
                        priority
                      />
                    </span>

                    <h2 className="font-editorial mt-3 text-[16px] sm:text-[21px] font-medium text-[#292B25] group-hover:text-[#596B50] transition-colors duration-200 leading-tight line-clamp-2">
                      {candidate.name[lang]}
                    </h2>

                    <span className="mt-1 text-[10px] sm:text-[11px] font-medium uppercase tracking-[0.12em] text-[#596B50] truncate max-w-full block">
                      <span className="sm:hidden">{candidate.partyShort}</span>
                      <span className="hidden sm:inline">{candidate.party}</span>
                    </span>
                  </button>

                  <div className="mt-2.5 sm:mt-3 tabular-nums">
                    <div className="text-[19px] sm:text-[24px] font-medium text-[#292B25] tracking-[-0.02em] leading-none">
                      {candidate.percentage.toFixed(1)}%
                    </div>
                    <div className="mt-1 text-[11px] sm:text-xs text-[#54564D]">
                      {formatVotes(candidate.totalVotes)} {t.votesWord}
                    </div>
                  </div>

                  {votedHere && (
                    <p className="mt-1.5 text-[11px] font-medium text-[#596B50]">
                      {t.sessionVotedBadge}
                    </p>
                  )}

                  <div className="mt-auto pt-3.5 sm:pt-4 w-full flex justify-center">
                    <button
                      type="button"
                      onClick={() => onStartVote(candidate)}
                      className="min-h-[44px] w-full max-w-[144px] px-3 rounded-sm bg-[#E9E4D9]/80 hover:bg-[#292B25] border border-[#292B25]/35 hover:border-[#292B25] text-[#292B25] hover:text-[#E9E4D9] text-[11px] sm:text-xs font-medium uppercase tracking-[0.14em] inline-flex items-center justify-center cursor-pointer transition-all duration-200 active:scale-[0.98]"
                    >
                      {t.voteBtn}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* Single Upper Responsive Advertisement Placement */}
      <AdSenseBanner placement="below-top-3" lang={lang} slotIndex={1} />

      {/* 3. Other Candidates (#4 Onwards) — Separate Slim Horizontal Rows */}
      {rest.length > 0 && (
        <div className="pt-1">
          <div className="pb-3 flex items-center justify-between text-[10px] uppercase tracking-[0.2em] text-[#54564D]">
            <span>{lang === 'hi' ? 'अन्य उम्मीदवार' : 'Other Nominees'}</span>
            <span className="tabular-nums">04 — 0{standings.length}</span>
          </div>

          <div className="border-t border-[#CFC8BA] divide-y divide-[#CFC8BA] border-b border-b-[#CFC8BA]">
            {rest.map((candidate) => {
              const votedHere = sessionVotedCandidateId === candidate.id;

              return (
                <article
                  key={candidate.id}
                  data-testid={`candidate-card-${candidate.id}`}
                  className="py-3.5 sm:py-4 flex items-center gap-2.5 sm:gap-5 transition-colors duration-200 hover:bg-[#D9D3C7]/35 px-0.5 sm:px-3"
                >
                  <span className="font-editorial italic w-5 sm:w-6 text-sm sm:text-base text-[#596B50] tabular-nums shrink-0 text-center">
                    0{candidate.rank}
                  </span>

                  <button
                    type="button"
                    onClick={() => onOpenProfile(candidate)}
                    aria-label={`${candidate.name[lang]} · ${t.profileBtn}`}
                    className="group flex items-center gap-2.5 sm:gap-4 min-w-0 flex-1 min-h-[48px] text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#596B50] rounded-sm"
                  >
                    <span className="shrink-0 transition-transform duration-300 group-hover:scale-[1.04] group-active:scale-[0.97]">
                      <CandidateAvatar
                        src={candidate.photoUrl}
                        name={candidate.name[lang]}
                        sizeClass="w-11 h-11 sm:w-12 sm:h-12"
                      />
                    </span>

                    <span className="min-w-0 flex-1 block">
                      <h2 className="font-editorial text-[16px] sm:text-[19px] font-medium text-[#292B25] group-hover:text-[#596B50] transition-colors duration-200 leading-tight sm:truncate">
                        {candidate.name[lang]}
                      </h2>
                      <span className="block text-[11px] sm:text-xs text-[#54564D] mt-0.5 truncate">
                        <span className="sm:hidden uppercase tracking-[0.08em] text-[#596B50] font-medium">
                          {candidate.partyShort}
                        </span>
                        <span className="hidden sm:inline">{candidate.party}</span>
                      </span>
                      {votedHere && (
                        <span className="block text-[11px] font-medium text-[#596B50] mt-0.5">
                          {t.sessionVotedBadge}
                        </span>
                      )}
                    </span>
                  </button>

                  <div className="text-right shrink-0 tabular-nums mr-0.5 sm:mr-2">
                    <div className="text-sm sm:text-base font-medium text-[#292B25] leading-tight">
                      {candidate.percentage.toFixed(1)}%
                    </div>
                    <div className="text-[11px] sm:text-xs text-[#54564D] mt-0.5">
                      {formatVotes(candidate.totalVotes)}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onStartVote(candidate)}
                    className="min-h-[44px] px-3.5 sm:px-6 rounded-sm bg-[#EFEBE2]/80 hover:bg-[#292B25] border border-[#292B25]/35 hover:border-[#292B25] text-[#292B25] hover:text-[#E9E4D9] text-[11px] sm:text-xs font-medium uppercase tracking-[0.14em] shrink-0 cursor-pointer transition-all duration-200 active:scale-[0.97]"
                  >
                    {t.voteBtn}
                  </button>
                </article>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
