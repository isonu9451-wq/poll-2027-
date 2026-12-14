import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ChevronRight, Search } from 'lucide-react';
import { CANDIDATES, CANDIDATE_BY_ID, type Language } from '../config/candidates';
import {
  REGION_LABELS,
  UP_DISTRICTS,
  UP_REGIONS,
  type DistrictConfig,
  type UpRegion,
} from '../config/districts';
import type { Translations } from '../config/i18n';
import {
  allocatePercentagesTo100,
  buildDistrictDisplayStats,
  computePartyDistrictLeads,
  createEmptyCandidateVotesMap,
  DISTRICT_LEAD_MIN_VOTES,
  getDistrictLeader,
  type DistrictStatRecord,
} from '../shared/pollMath';

interface DistrictResultsViewProps {
  lang: Language;
  t: Translations;
  districtStatsBySlug: Record<string, DistrictStatRecord>;
  initialDistrictSlug?: string | null;
  onBack: () => void;
}

export function DistrictResultsView({
  lang,
  t,
  districtStatsBySlug,
  initialDistrictSlug = null,
  onBack,
}: DistrictResultsViewProps) {
  const [search, setSearch] = useState('');
  const [sortMode, setSortMode] = useState<'az' | 'votes'>('az');
  const [regionFilter, setRegionFilter] = useState<'ALL' | UpRegion>('ALL');
  const [selectedDistrict, setSelectedDistrict] = useState<DistrictConfig | null>(
    () =>
      initialDistrictSlug
        ? (UP_DISTRICTS.find((d) => d.slug === initialDistrictSlug) ?? null)
        : null,
  );

  useEffect(() => {
    if (initialDistrictSlug) {
      setSelectedDistrict(
        UP_DISTRICTS.find((d) => d.slug === initialDistrictSlug) ?? null,
      );
    }
  }, [initialDistrictSlug]);

  const displayStatsBySlug = useMemo(
    () => buildDistrictDisplayStats(UP_DISTRICTS, districtStatsBySlug),
    [districtStatsBySlug],
  );

  const totalsSummary = useMemo(() => {
    let totalSimulated = 0;
    let totalVerified = 0;
    for (const d of UP_DISTRICTS) {
      const s = displayStatsBySlug[d.slug];
      if (s) {
        totalSimulated += s.simulatedVotes;
        totalVerified += s.verifiedVotes;
      }
    }
    return { totalSimulated, totalVerified };
  }, [displayStatsBySlug]);

  const partyLeads = useMemo(
    () => computePartyDistrictLeads(UP_DISTRICTS, displayStatsBySlug),
    [displayStatsBySlug],
  );

  const filteredDistricts = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = UP_DISTRICTS.filter((d) => {
      if (regionFilter !== 'ALL' && d.region !== regionFilter) return false;
      if (!q) return true;
      return (
        d.name.en.toLowerCase().includes(q) ||
        d.name.hi.toLowerCase().includes(q) ||
        d.region.toLowerCase().includes(q) ||
        REGION_LABELS[d.region].hi.toLowerCase().includes(q)
      );
    });

    return list.sort((a, b) => {
      if (sortMode === 'votes') {
        const va = displayStatsBySlug[a.slug]?.totalVotes ?? 0;
        const vb = displayStatsBySlug[b.slug]?.totalVotes ?? 0;
        if (vb !== va) return vb - va;
      }
      return a.name[lang].localeCompare(
        b.name[lang],
        lang === 'hi' ? 'hi-IN' : 'en-IN',
      );
    });
  }, [search, regionFilter, sortMode, displayStatsBySlug, lang]);

  // District Detail View
  if (selectedDistrict) {
    const stat = displayStatsBySlug[selectedDistrict.slug];
    const totalVotes = stat?.totalVotes ?? 0;
    const simulatedVotes = stat?.simulatedVotes ?? 0;
    const verifiedVotes = stat?.verifiedVotes ?? 0;
    const hasEnoughVotes = totalVotes >= DISTRICT_LEAD_MIN_VOTES;
    const candidateVotes = stat?.candidateVotes ?? createEmptyCandidateVotesMap();
    const simulatedCandidateVotes =
      stat?.simulatedCandidateVotes ?? createEmptyCandidateVotesMap();
    const verifiedCandidateVotes =
      stat?.verifiedCandidateVotes ?? createEmptyCandidateVotesMap();

    const orderedCandidates = [...CANDIDATES].sort(
      (a, b) => (candidateVotes[b.id] ?? 0) - (candidateVotes[a.id] ?? 0),
    );
    const pcts = hasEnoughVotes
      ? allocatePercentagesTo100(
          orderedCandidates.map((c) => candidateVotes[c.id] ?? 0),
        )
      : orderedCandidates.map(() => 0);

    return (
      <section
        aria-label={selectedDistrict.name[lang]}
        className="max-w-[920px] mx-auto px-4 sm:px-8 py-8 sm:py-10 space-y-6"
      >
        <div className="flex items-center gap-3.5">
          <button
            type="button"
            onClick={() => setSelectedDistrict(null)}
            className="min-h-[44px] px-3.5 rounded-sm bg-[#EFEBE2] hover:bg-[#D9D3C7] border border-[#C6BFAE] text-xs font-medium uppercase tracking-[0.12em] text-[#292B25] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t.backBtn}</span>
          </button>
          <div>
            <h1 className="font-editorial text-2xl sm:text-3xl font-medium text-[#292B25]">
              {selectedDistrict.name[lang]}
            </h1>
            <p className="text-xs text-[#54564D] tabular-nums mt-0.5">
              {REGION_LABELS[selectedDistrict.region][lang]} ·{' '}
              {totalVotes.toLocaleString('en-IN')} {t.votesWord} (
              {simulatedVotes.toLocaleString('en-IN')} {t.simulatedShort} ·{' '}
              {verifiedVotes.toLocaleString('en-IN')} {t.verifiedShort})
            </p>
          </div>
        </div>

        <div className="bg-[#EFEBE2]/90 border border-[#CFC8BA] rounded-sm p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#D9D3C7]">
            <h2 className="font-editorial text-xl font-medium text-[#292B25]">
              {t.districtCandidateBreakdown}
            </h2>
            <span className="text-xs font-medium text-[#596B50] tabular-nums">
              {t.simulatedShort}: {simulatedVotes.toLocaleString('en-IN')} ·{' '}
              {t.verifiedShort}: {verifiedVotes.toLocaleString('en-IN')}
            </span>
          </div>

          <div className="space-y-4">
            {orderedCandidates.map((candidate, idx) => {
              const votes = candidateVotes[candidate.id] ?? 0;
              const simCount = simulatedCandidateVotes[candidate.id] ?? 0;
              const verCount = verifiedCandidateVotes[candidate.id] ?? 0;
              const pct = pcts[idx] ?? 0;
              const barWidth = hasEnoughVotes ? `${Math.max(2, pct)}%` : '0%';
              const barColor =
                idx === 0 ? '#596B50' : idx === 1 ? '#B49A70' : '#8C897E';

              return (
                <div key={candidate.id} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-editorial text-base sm:text-lg font-medium text-[#292B25] truncate">
                        {candidate.name[lang]}
                      </span>
                      <span className="text-[11px] uppercase tracking-[0.12em] text-[#596B50] shrink-0">
                        {candidate.partyShort}
                      </span>
                    </div>

                    <div className="text-xs font-medium text-[#292B25] tabular-nums shrink-0 text-right">
                      {hasEnoughVotes
                        ? `${pct.toFixed(1)}% (${votes.toLocaleString('en-IN')})`
                        : `${votes.toLocaleString('en-IN')}`}
                    </div>
                  </div>

                  <div className="h-[5px] w-full bg-[#D9D3C7] overflow-hidden">
                    <div
                      className="h-full transition-all duration-300"
                      style={{
                        width: barWidth,
                        backgroundColor: barColor,
                      }}
                    />
                  </div>

                  <div className="flex justify-end text-[11px] text-[#54564D] tabular-nums">
                    {t.simulatedShort}: {simCount.toLocaleString('en-IN')} ·{' '}
                    {t.verifiedShort}: {verCount.toLocaleString('en-IN')}
                  </div>
                </div>
              );
            })}
          </div>

          <p className="pt-4 border-t border-[#D9D3C7] text-xs text-[#54564D] leading-relaxed">
            {t.districtDetailDisclaimer}
          </p>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label={t.districtResultsTitle}
      className="max-w-[920px] mx-auto px-4 sm:px-8 py-8 sm:py-10 space-y-6"
    >
      <div className="flex items-center gap-3.5">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] px-3.5 rounded-sm bg-[#EFEBE2] hover:bg-[#D9D3C7] border border-[#C6BFAE] text-xs font-medium uppercase tracking-[0.12em] text-[#292B25] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t.backBtn}</span>
        </button>
        <h1 className="font-editorial text-2xl sm:text-3xl font-medium text-[#292B25]">
          {t.districtResultsTitle}
        </h1>
      </div>

      {/* Party Lead Summary Card */}
      <div className="bg-[#EFEBE2]/90 border border-[#CFC8BA] rounded-sm p-5 space-y-4">
        <div className="space-y-1.5">
          <h2 className="font-editorial text-xl font-medium text-[#292B25]">
            {t.districtSummaryTitle}
          </h2>
          <p className="text-xs text-[#54564D] leading-relaxed">
            {t.districtSummaryNote}
          </p>
          <p className="text-xs font-medium text-[#596B50] tabular-nums pt-0.5">
            {totalsSummary.totalSimulated.toLocaleString('en-IN')}{' '}
            {t.simulatedVotesLabel} ·{' '}
            {totalsSummary.totalVerified.toLocaleString('en-IN')}{' '}
            {t.verifiedVotesLabel}
          </p>
        </div>

        {partyLeads.length === 0 ? (
          <p className="text-xs text-[#54564D] leading-relaxed">
            {t.districtSummaryEmpty}
          </p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {partyLeads.map((entry, idx) => (
              <div
                key={entry.candidate.id}
                className={`flex items-baseline justify-between gap-2 px-3.5 py-2.5 rounded-sm bg-[#E9E4D9] border ${
                  idx === 0 ? 'border-[#B49A70]' : 'border-[#CFC8BA]'
                }`}
              >
                <span className="text-xs font-medium uppercase tracking-[0.12em] text-[#54564D] truncate">
                  {entry.candidate.partyShort}
                </span>
                <span className="font-editorial text-lg font-medium text-[#292B25] tabular-nums shrink-0">
                  {entry.districtsLed}{' '}
                  <span className="font-sans text-[11px] font-normal text-[#54564D]">
                    {t.districtsLedUnit}
                  </span>
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Search + Sort Toggle */}
      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#54564D] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.searchDistrictPlaceholder}
            aria-label={t.searchDistrictPlaceholder}
            className="w-full min-h-[44px] pl-10 pr-4 rounded-sm bg-[#EFEBE2] border border-[#C6BFAE] text-sm text-[#292B25] placeholder:text-[#54564D]"
          />
        </div>

        <div
          role="group"
          aria-label="Sort districts"
          className="p-1 bg-[#EFEBE2] border border-[#C6BFAE] rounded-sm grid grid-cols-2 gap-1 shrink-0"
        >
          <button
            type="button"
            onClick={() => setSortMode('az')}
            aria-pressed={sortMode === 'az'}
            className={`min-h-[44px] px-3.5 rounded-sm text-xs font-medium uppercase tracking-[0.1em] cursor-pointer transition-colors ${
              sortMode === 'az'
                ? 'bg-[#292B25] text-[#E9E4D9]'
                : 'text-[#54564D] hover:text-[#292B25]'
            }`}
          >
            {t.sortAZ}
          </button>
          <button
            type="button"
            onClick={() => setSortMode('votes')}
            aria-pressed={sortMode === 'votes'}
            className={`min-h-[44px] px-3.5 rounded-sm text-xs font-medium uppercase tracking-[0.1em] cursor-pointer transition-colors ${
              sortMode === 'votes'
                ? 'bg-[#292B25] text-[#E9E4D9]'
                : 'text-[#54564D] hover:text-[#292B25]'
            }`}
          >
            {t.sortMostVotes}
          </button>
        </div>
      </div>

      {/* Region Filter Strip (All + 6 UP Regions) */}
      <div
        role="group"
        aria-label="UP Regions"
        className="flex items-center gap-2 overflow-x-auto pb-1"
      >
        <button
          type="button"
          onClick={() => setRegionFilter('ALL')}
          aria-pressed={regionFilter === 'ALL'}
          className={`min-h-[44px] px-4 rounded-sm text-xs font-medium uppercase tracking-[0.12em] whitespace-nowrap cursor-pointer border transition-colors ${
            regionFilter === 'ALL'
              ? 'bg-[#292B25] text-[#E9E4D9] border-[#292B25]'
              : 'bg-[#EFEBE2] text-[#292B25] border-[#C6BFAE] hover:bg-[#D9D3C7]'
          }`}
        >
          {t.regionAll} (75)
        </button>

        {UP_REGIONS.map((region) => {
          const active = regionFilter === region;
          return (
            <button
              key={region}
              type="button"
              onClick={() => setRegionFilter(region)}
              aria-pressed={active}
              className={`min-h-[44px] px-4 rounded-sm text-xs font-medium uppercase tracking-[0.12em] whitespace-nowrap cursor-pointer border transition-colors ${
                active
                  ? 'bg-[#292B25] text-[#E9E4D9] border-[#292B25]'
                  : 'bg-[#EFEBE2] text-[#292B25] border-[#C6BFAE] hover:bg-[#D9D3C7]'
              }`}
            >
              {REGION_LABELS[region][lang]}
            </button>
          );
        })}
      </div>

      {/* Districts List */}
      <div className="bg-[#EFEBE2]/90 border border-[#CFC8BA] rounded-sm divide-y divide-[#D9D3C7] overflow-hidden">
        {filteredDistricts.length === 0 ? (
          <p className="p-6 text-sm text-center text-[#54564D]">
            {t.noDistrictsFound}
          </p>
        ) : (
          filteredDistricts.map((district) => {
            const stat = displayStatsBySlug[district.slug];
            const leader = getDistrictLeader(stat);
            const leaderCandidate = leader.leaderCandidateId
              ? CANDIDATE_BY_ID[leader.leaderCandidateId]
              : null;

            return (
              <button
                key={district.slug}
                type="button"
                data-testid={`district-row-${district.slug}`}
                onClick={() => setSelectedDistrict(district)}
                className="w-full min-h-[56px] px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-[#D9D3C7]/60 cursor-pointer transition-colors"
              >
                <div className="min-w-0">
                  <div className="font-editorial text-lg font-medium text-[#292B25]">
                    {district.name[lang]}
                  </div>
                  <div className="text-xs text-[#54564D] mt-0.5">
                    {REGION_LABELS[district.region][lang]}
                    {stat && stat.verifiedVotes > 0 && (
                      <span className="tabular-nums">
                        {' '}
                        · {stat.verifiedVotes.toLocaleString('en-IN')}{' '}
                        {t.verifiedVotesLabel}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  {leader.hasEnoughVotes && leaderCandidate && stat ? (
                    <div className="text-right">
                      <span className="text-xs font-medium uppercase tracking-[0.1em] text-[#596B50]">
                        {leaderCandidate.partyShort}
                      </span>
                      <div className="text-[11px] text-[#54564D] tabular-nums">
                        {stat.totalVotes.toLocaleString('en-IN')} {t.votesWord}
                      </div>
                    </div>
                  ) : (
                    <span className="text-xs text-[#54564D]">
                      {t.notEnoughVotesYet}
                    </span>
                  )}
                  <ChevronRight className="w-4 h-4 text-[#54564D]" />
                </div>
              </button>
            );
          })
        )}
      </div>
    </section>
  );
}
