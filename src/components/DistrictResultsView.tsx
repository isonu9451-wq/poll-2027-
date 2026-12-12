import { useMemo, useState } from 'react';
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
  onBack: () => void;
}

export function DistrictResultsView({
  lang,
  t,
  districtStatsBySlug,
  onBack,
}: DistrictResultsViewProps) {
  const [search, setSearch] = useState('');
  const [sortMode, setSortMode] = useState<'az' | 'votes'>('az');
  const [regionFilter, setRegionFilter] = useState<'ALL' | UpRegion>('ALL');
  const [selectedDistrict, setSelectedDistrict] = useState<DistrictConfig | null>(
    null,
  );

  const partyLeads = useMemo(
    () => computePartyDistrictLeads(UP_DISTRICTS, districtStatsBySlug),
    [districtStatsBySlug],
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
        const va = districtStatsBySlug[a.slug]?.totalVerifiedVotes ?? 0;
        const vb = districtStatsBySlug[b.slug]?.totalVerifiedVotes ?? 0;
        if (vb !== va) return vb - va;
      }
      return a.name[lang].localeCompare(
        b.name[lang],
        lang === 'hi' ? 'hi-IN' : 'en-IN',
      );
    });
  }, [search, regionFilter, sortMode, districtStatsBySlug, lang]);

  // District Detail View
  if (selectedDistrict) {
    const stat = districtStatsBySlug[selectedDistrict.slug];
    const totalVerifiedVotes = stat?.totalVerifiedVotes ?? 0;
    const hasEnoughVotes = totalVerifiedVotes >= DISTRICT_LEAD_MIN_VOTES;
    const candidateVotes = stat?.candidateVotes ?? createEmptyCandidateVotesMap();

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
        className="max-w-[600px] mx-auto px-4 py-6 space-y-5"
      >
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setSelectedDistrict(null)}
            className="min-h-[44px] px-3.5 rounded-xl bg-white hover:bg-[#EDEDED] border border-[#E3E3E3] text-sm font-medium text-[#0D0D0D] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t.backBtn}</span>
          </button>
          <div>
            <h1 className="text-xl font-medium text-[#0D0D0D]">
              {selectedDistrict.name[lang]}
            </h1>
            <p className="text-xs text-[#6B6B6B]">
              {REGION_LABELS[selectedDistrict.region][lang]} ·{' '}
              <span className="tabular-nums">
                {totalVerifiedVotes.toLocaleString('en-IN')} {t.verifiedVotesLabel}
              </span>
            </p>
          </div>
        </div>

        <div className="bg-white border border-[#E3E3E3] rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-medium text-[#0D0D0D]">
              {t.districtCandidateBreakdown}
            </h2>
            {!hasEnoughVotes && (
              <span className="text-xs font-medium text-[#6B6B6B]">
                {t.notEnoughVotesYet}
              </span>
            )}
          </div>

          <div className="space-y-3.5">
            {orderedCandidates.map((candidate, idx) => {
              const votes = candidateVotes[candidate.id] ?? 0;
              const pct = pcts[idx] ?? 0;
              const barWidth = hasEnoughVotes ? `${Math.max(2, pct)}%` : '0%';

              return (
                <div key={candidate.id} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        aria-hidden="true"
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: candidate.ringColor }}
                      />
                      <span className="font-medium text-[#0D0D0D] truncate">
                        {candidate.name[lang]}
                      </span>
                      <span className="text-xs text-[#6B6B6B] shrink-0">
                        {candidate.partyShort}
                      </span>
                    </div>

                    <div className="text-xs font-medium text-[#0D0D0D] tabular-nums shrink-0">
                      {hasEnoughVotes
                        ? `${pct.toFixed(1)}% (${votes.toLocaleString('en-IN')})`
                        : `${votes.toLocaleString('en-IN')}`}
                    </div>
                  </div>

                  <div className="h-2 w-full rounded-full bg-[#F7F7F7] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: barWidth,
                        backgroundColor: candidate.ringColor,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <p className="pt-3 border-t border-[#E3E3E3] text-xs text-[#6B6B6B] leading-relaxed">
            {t.districtDetailDisclaimer}
          </p>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label={t.districtResultsTitle}
      className="max-w-[600px] mx-auto px-4 py-6 space-y-5"
    >
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] px-3.5 rounded-xl bg-white hover:bg-[#EDEDED] border border-[#E3E3E3] text-sm font-medium text-[#0D0D0D] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t.backBtn}</span>
        </button>
        <h1 className="text-2xl font-medium text-[#0D0D0D]">
          {t.districtResultsTitle}
        </h1>
      </div>

      {/* Party Lead Summary Card */}
      <div className="bg-white border border-[#E3E3E3] rounded-2xl p-4 space-y-3">
        <h2 className="text-sm font-medium text-[#0D0D0D]">
          {t.districtSummaryTitle}
        </h2>
        {partyLeads.length === 0 ? (
          <p className="text-xs text-[#6B6B6B] leading-relaxed">
            {t.districtSummaryEmpty}
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            {partyLeads.map((entry) => (
              <div
                key={entry.candidate.id}
                className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#F7F7F7] border border-[#E3E3E3]"
              >
                <span className="flex items-center gap-2 min-w-0">
                  <span
                    aria-hidden="true"
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: entry.candidate.ringColor }}
                  />
                  <span className="text-xs font-medium text-[#0D0D0D] truncate">
                    {entry.candidate.partyShort}
                  </span>
                </span>
                <span className="text-xs font-semibold text-[#0D0D0D] tabular-nums shrink-0">
                  {entry.districtsLed} {t.districtsLedUnit}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Search + Sort Toggle */}
      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#6B6B6B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.searchDistrictPlaceholder}
            aria-label={t.searchDistrictPlaceholder}
            className="w-full min-h-[44px] pl-10 pr-4 rounded-xl bg-white border border-[#E3E3E3] text-sm text-[#0D0D0D] placeholder:text-[#6B6B6B]"
          />
        </div>

        <div
          role="group"
          aria-label="Sort districts"
          className="p-1 bg-white border border-[#E3E3E3] rounded-xl grid grid-cols-2 gap-1 shrink-0"
        >
          <button
            type="button"
            onClick={() => setSortMode('az')}
            aria-pressed={sortMode === 'az'}
            className={`min-h-[44px] px-3 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
              sortMode === 'az'
                ? 'bg-[#2563eb] text-white'
                : 'text-[#6B6B6B] hover:text-[#0D0D0D]'
            }`}
          >
            {t.sortAZ}
          </button>
          <button
            type="button"
            onClick={() => setSortMode('votes')}
            aria-pressed={sortMode === 'votes'}
            className={`min-h-[44px] px-3 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
              sortMode === 'votes'
                ? 'bg-[#2563eb] text-white'
                : 'text-[#6B6B6B] hover:text-[#0D0D0D]'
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
          className={`min-h-[44px] px-4 rounded-full text-xs font-medium whitespace-nowrap cursor-pointer border transition-colors ${
            regionFilter === 'ALL'
              ? 'bg-[#0D0D0D] text-white border-[#0D0D0D]'
              : 'bg-white text-[#0D0D0D] border-[#E3E3E3] hover:bg-[#EDEDED]'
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
              className={`min-h-[44px] px-4 rounded-full text-xs font-medium whitespace-nowrap cursor-pointer border transition-colors ${
                active
                  ? 'bg-[#0D0D0D] text-white border-[#0D0D0D]'
                  : 'bg-white text-[#0D0D0D] border-[#E3E3E3] hover:bg-[#EDEDED]'
              }`}
            >
              {REGION_LABELS[region][lang]}
            </button>
          );
        })}
      </div>

      {/* Districts List */}
      <div className="bg-white border border-[#E3E3E3] rounded-2xl divide-y divide-[#E3E3E3] overflow-hidden">
        {filteredDistricts.length === 0 ? (
          <p className="p-6 text-sm text-center text-[#6B6B6B]">
            {t.noDistrictsFound}
          </p>
        ) : (
          filteredDistricts.map((district) => {
            const stat = districtStatsBySlug[district.slug];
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
                className="w-full min-h-[56px] px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-[#F7F7F7] cursor-pointer transition-colors"
              >
                <div className="min-w-0">
                  <div className="text-sm font-medium text-[#0D0D0D]">
                    {district.name[lang]}
                  </div>
                  <div className="text-xs text-[#6B6B6B]">
                    {REGION_LABELS[district.region][lang]}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {leader.hasEnoughVotes && leaderCandidate ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0D0D0D]">
                      <span
                        aria-hidden="true"
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: leaderCandidate.ringColor }}
                      />
                      <span>{leaderCandidate.partyShort}</span>
                    </span>
                  ) : (
                    <span className="text-xs text-[#6B6B6B]">
                      {t.notEnoughVotesYet}
                    </span>
                  )}
                  <ChevronRight className="w-4 h-4 text-[#6B6B6B]" />
                </div>
              </button>
            );
          })
        )}
      </div>
    </section>
  );
}
