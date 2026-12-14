import { useMemo } from 'react';
import { ArrowRight } from 'lucide-react';
import { CANDIDATE_BY_ID, type Language } from '../config/candidates';
import { REGION_LABELS, UP_DISTRICTS } from '../config/districts';
import type { Translations } from '../config/i18n';
import {
  buildDistrictDisplayStats,
  computePartyDistrictLeads,
  getDistrictLeader,
  type DistrictStatRecord,
} from '../shared/pollMath';

interface DistrictResultsPreviewProps {
  lang: Language;
  t: Translations;
  districtStatsBySlug: Record<string, DistrictStatRecord>;
  onOpenAllDistricts: () => void;
  onOpenDistrict: (slug: string) => void;
}

const FEATURED_DISTRICT_SLUGS = [
  'lucknow',
  'varanasi',
  'prayagraj',
  'kanpur-nagar',
  'agra',
  'gorakhpur',
] as const;

export function DistrictResultsPreview({
  lang,
  t,
  districtStatsBySlug,
  onOpenAllDistricts,
  onOpenDistrict,
}: DistrictResultsPreviewProps) {
  const displayStatsBySlug = useMemo(
    () => buildDistrictDisplayStats(UP_DISTRICTS, districtStatsBySlug),
    [districtStatsBySlug],
  );

  const partyLeads = useMemo(
    () => computePartyDistrictLeads(UP_DISTRICTS, displayStatsBySlug),
    [displayStatsBySlug],
  );

  const totalsSummary = useMemo(() => {
    let simulated = 0;
    let verified = 0;
    for (const d of UP_DISTRICTS) {
      const s = displayStatsBySlug[d.slug];
      if (s) {
        simulated += s.simulatedVotes;
        verified += s.verifiedVotes;
      }
    }
    return { simulated, verified };
  }, [displayStatsBySlug]);

  const featuredDistricts = useMemo(
    () =>
      FEATURED_DISTRICT_SLUGS.map((slug) =>
        UP_DISTRICTS.find((d) => d.slug === slug),
      ).filter((d): d is (typeof UP_DISTRICTS)[number] => Boolean(d)),
    [],
  );

  return (
    <section
      id="district-overview"
      aria-label={t.districtResultsTitle}
      className="pt-4 sm:pt-6 space-y-7"
    >
      {/* Editorial Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2">
          <p className="text-[10px] font-medium uppercase tracking-[0.22em] text-[#596B50]">
            {lang === 'hi' ? 'क्षेत्रीय जनमत · 75 ज़िले' : 'Regional Breakdown · 75 Districts'}
          </p>
          <h2 className="font-editorial text-[30px] sm:text-[38px] font-medium tracking-[-0.02em] leading-[1.08] text-[#292B25]">
            {t.districtResultsTitle}
          </h2>
          <p className="text-xs sm:text-sm text-[#54564D] max-w-xl leading-relaxed tabular-nums">
            {totalsSummary.simulated.toLocaleString('en-IN')} {t.simulatedVotesLabel} ·{' '}
            {totalsSummary.verified.toLocaleString('en-IN')} {t.verifiedVotesLabel}
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenAllDistricts}
          className="min-h-[46px] px-5 rounded-sm bg-[#292B25] hover:bg-[#1B1D19] text-[#E9E4D9] border border-[#292B25] hover:border-[#B49A70] text-[11px] font-medium uppercase tracking-[0.16em] inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer transition-all duration-200 active:scale-[0.98]"
        >
          <span>
            {lang === 'hi' ? 'सभी 75 ज़िले देखें' : 'View all 75 districts'}
          </span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Party Lead Editorial Summary Bar */}
      {partyLeads.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {partyLeads.map((entry, idx) => (
            <div
              key={entry.candidate.id}
              className={`bg-[#EFEBE2]/85 border px-4 py-3.5 rounded-sm flex items-baseline justify-between gap-3 ${
                idx === 0 ? 'border-[#B49A70]' : 'border-[#CFC8BA]'
              }`}
            >
              <span className="text-xs font-medium uppercase tracking-[0.14em] text-[#54564D]">
                {entry.candidate.partyShort}
              </span>
              <span className="font-editorial text-xl sm:text-2xl font-medium text-[#292B25] tabular-nums">
                {entry.districtsLed}{' '}
                <span className="font-sans text-[11px] font-normal text-[#54564D]">
                  {t.districtsLedUnit}
                </span>
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Curated Key Districts Snapshot Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {featuredDistricts.map((district) => {
          const stat = displayStatsBySlug[district.slug];
          const leader = getDistrictLeader(stat);
          const leaderCandidate = leader.leaderCandidateId
            ? CANDIDATE_BY_ID[leader.leaderCandidateId]
            : null;
          const totalVotes = stat?.totalVotes ?? 0;
          const leaderVotes =
            leaderCandidate && stat ? (stat.candidateVotes[leaderCandidate.id] ?? 0) : 0;
          const sharePct = totalVotes > 0 ? Math.round((leaderVotes / totalVotes) * 100) : 0;

          return (
            <button
              key={district.slug}
              type="button"
              onClick={() => onOpenDistrict(district.slug)}
              className="group min-h-[48px] p-4 rounded-sm bg-[#EFEBE2]/75 hover:bg-[#D9D3C7]/75 border border-[#CFC8BA] hover:border-[#B49A70] text-left cursor-pointer transition-all duration-200 flex flex-col justify-between gap-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-editorial text-lg font-medium text-[#292B25] group-hover:text-[#596B50] transition-colors">
                    {district.name[lang]}
                  </div>
                  <div className="text-[11px] uppercase tracking-[0.14em] text-[#54564D] mt-0.5">
                    {REGION_LABELS[district.region][lang]}
                  </div>
                </div>
                {leaderCandidate && (
                  <span className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#596B50] shrink-0">
                    {leaderCandidate.partyShort}
                  </span>
                )}
              </div>

              <div className="space-y-1.5">
                <div className="h-[3px] w-full bg-[#D9D3C7] overflow-hidden">
                  <div
                    className="h-full bg-[#596B50] transition-all duration-300"
                    style={{ width: `${Math.max(8, sharePct)}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-[#54564D] tabular-nums">
                  <span>{sharePct}% lead</span>
                  <span>
                    {totalVotes.toLocaleString('en-IN')} {t.votesWord}
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
