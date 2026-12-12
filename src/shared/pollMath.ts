import {
  ALLOWED_CANDIDATE_IDS,
  CANDIDATES,
  type CandidateConfig,
  type CandidateId,
} from '../config/candidates.ts';
import {
  DISTRICT_BY_SLUG,
  type DistrictConfig,
  type UpRegion,
} from '../config/districts.ts';

export interface CandidateStanding extends CandidateConfig {
  verifiedVotes: number;
  totalVotes: number;
  percentage: number;
  rank: number;
}

export interface DistrictStatRecord {
  districtSlug: string;
  region: UpRegion;
  totalVerifiedVotes: number;
  candidateVotes: Record<CandidateId, number>;
  updatedAt?: string;
}

export const DISTRICT_LEAD_MIN_VOTES = 50;

/**
 * Allocates tenths-of-a-percent using largest remainder (Hamilton method)
 * so displayed percentages sum strictly to 100.0% whenever totalVotes > 0.
 */
export function allocatePercentagesTo100(counts: number[]): number[] {
  const total = counts.reduce((sum, n) => sum + Math.max(0, n), 0);
  if (total <= 0) {
    return counts.map(() => 0);
  }

  const exactTenths = counts.map((c) => (Math.max(0, c) / total) * 1000);
  const floored = exactTenths.map((v) => Math.floor(v));
  let remainder = 1000 - floored.reduce((s, n) => s + n, 0);

  const indicesByFraction = exactTenths
    .map((v, i) => ({ i, frac: v - floored[i] }))
    .sort((a, b) => b.frac - a.frac || a.i - b.i);

  let cursor = 0;
  while (remainder > 0 && indicesByFraction.length > 0) {
    floored[indicesByFraction[cursor % indicesByFraction.length].i] += 1;
    remainder -= 1;
    cursor += 1;
  }

  return floored.map((t) => Number((t / 10).toFixed(1)));
}

export function calculateCandidateStandings(
  candidates: CandidateConfig[],
  verifiedCounts: Partial<Record<CandidateId, number>>,
): {
  totalVotes: number;
  totalVerifiedVotes: number;
  totalBaselineVotes: number;
  standings: CandidateStanding[];
} {
  let totalVerifiedVotes = 0;
  let totalBaselineVotes = 0;

  const combined = candidates.map((c, originalIndex) => {
    const verified = Math.max(0, Math.floor(verifiedCounts[c.id] ?? 0));
    const baseline = Math.max(0, Math.floor(c.baselineVotes));
    totalVerifiedVotes += verified;
    totalBaselineVotes += baseline;
    return {
      candidate: c,
      originalIndex,
      verifiedVotes: verified,
      totalVotes: baseline + verified,
    };
  });

  combined.sort((a, b) => {
    if (b.totalVotes !== a.totalVotes) return b.totalVotes - a.totalVotes;
    if (b.verifiedVotes !== a.verifiedVotes) return b.verifiedVotes - a.verifiedVotes;
    return a.originalIndex - b.originalIndex;
  });

  const percentages = allocatePercentagesTo100(combined.map((item) => item.totalVotes));

  const standings: CandidateStanding[] = combined.map((item, idx) => ({
    ...item.candidate,
    verifiedVotes: item.verifiedVotes,
    totalVotes: item.totalVotes,
    percentage: percentages[idx] ?? 0,
    rank: idx + 1,
  }));

  return {
    totalVotes: totalBaselineVotes + totalVerifiedVotes,
    totalVerifiedVotes,
    totalBaselineVotes,
    standings,
  };
}

export function validateVoteSubmissionInput(input: {
  candidateId?: unknown;
  age?: unknown;
  districtSlug?: unknown;
}):
  | {
      ok: true;
      candidateId: CandidateId;
      age: number;
      districtSlug: string;
      region: UpRegion;
    }
  | { ok: false; error: string } {
  const candidateId =
    typeof input.candidateId === 'string' ? input.candidateId.trim() : '';
  if (!ALLOWED_CANDIDATE_IDS.has(candidateId)) {
    return { ok: false, error: 'Invalid candidate selection.' };
  }

  const parsedAge =
    typeof input.age === 'number'
      ? input.age
      : typeof input.age === 'string' && /^\d+$/.test(input.age.trim())
        ? Number(input.age.trim())
        : NaN;
  if (!Number.isInteger(parsedAge) || parsedAge < 18 || parsedAge > 99) {
    return { ok: false, error: 'Age must be an integer between 18 and 99.' };
  }

  const districtSlug =
    typeof input.districtSlug === 'string' ? input.districtSlug.trim() : '';
  const district = DISTRICT_BY_SLUG[districtSlug];
  if (!district) {
    return { ok: false, error: 'Select a valid Uttar Pradesh district.' };
  }

  return {
    ok: true,
    candidateId: candidateId as CandidateId,
    age: parsedAge,
    districtSlug: district.slug,
    region: district.region,
  };
}

export function getDistrictLeader(stat: DistrictStatRecord | undefined): {
  hasEnoughVotes: boolean;
  totalVerifiedVotes: number;
  leaderCandidateId: CandidateId | null;
} {
  if (!stat || stat.totalVerifiedVotes < DISTRICT_LEAD_MIN_VOTES) {
    return {
      hasEnoughVotes: false,
      totalVerifiedVotes: stat?.totalVerifiedVotes ?? 0,
      leaderCandidateId: null,
    };
  }

  let topCid: CandidateId | null = null;
  let topCount = -1;
  let tied = false;

  for (const c of CANDIDATES) {
    const count = Math.max(0, Math.floor(stat.candidateVotes[c.id] ?? 0));
    if (count > topCount) {
      topCount = count;
      topCid = c.id;
      tied = false;
    } else if (count === topCount && count > 0) {
      tied = true;
    }
  }

  return {
    hasEnoughVotes: true,
    totalVerifiedVotes: stat.totalVerifiedVotes,
    leaderCandidateId: !tied && topCount > 0 ? topCid : null,
  };
}

export function computePartyDistrictLeads(
  districts: DistrictConfig[],
  statsBySlug: Record<string, DistrictStatRecord>,
): Array<{ candidate: CandidateConfig; districtsLed: number }> {
  const counts: Record<CandidateId, number> = {
    akhilesh: 0,
    yogi: 0,
    mayawati: 0,
    azad: 0,
    aradhana: 0,
    owaisi: 0,
  };

  for (const d of districts) {
    const leader = getDistrictLeader(statsBySlug[d.slug]);
    if (leader.hasEnoughVotes && leader.leaderCandidateId) {
      counts[leader.leaderCandidateId] += 1;
    }
  }

  return CANDIDATES.map((candidate) => ({
    candidate,
    districtsLed: counts[candidate.id],
  }))
    .filter((entry) => entry.districtsLed > 0)
    .sort((a, b) => b.districtsLed - a.districtsLed);
}

export function createEmptyCandidateVotesMap(): Record<CandidateId, number> {
  return {
    akhilesh: 0,
    yogi: 0,
    mayawati: 0,
    azad: 0,
    aradhana: 0,
    owaisi: 0,
  };
}
