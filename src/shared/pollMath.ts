import {
  ALLOWED_CANDIDATE_IDS,
  CANDIDATES,
  type CandidateConfig,
  type CandidateId,
} from '../config/candidates.ts';
import {
  DISTRICT_BY_SLUG,
  UP_DISTRICTS,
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

export interface DistrictDisplayStat {
  districtSlug: string;
  region: UpRegion;
  simulatedVotes: number;
  verifiedVotes: number;
  totalVotes: number;
  simulatedCandidateVotes: Record<CandidateId, number>;
  verifiedCandidateVotes: Record<CandidateId, number>;
  candidateVotes: Record<CandidateId, number>;
}

export const DISTRICT_LEAD_MIN_VOTES = 50;

/**
 * Allocates an exact integer total across weighted buckets using Hamilton largest-remainder method
 * so the returned integer array always sums strictly to `total`.
 */
export function allocateIntegerTotal(total: number, weights: number[]): number[] {
  const safeTotal = Math.max(0, Math.floor(total));
  if (weights.length === 0) return [];
  if (safeTotal === 0) return weights.map(() => 0);

  const positiveWeights = weights.map((w) => (Number.isFinite(w) && w > 0 ? w : 0));
  const weightSum = positiveWeights.reduce((s, w) => s + w, 0);
  const normalized =
    weightSum > 0 ? positiveWeights : positiveWeights.map(() => 1);
  const effectiveSum = normalized.reduce((s, w) => s + w, 0);

  const exactShares = normalized.map((w) => (w / effectiveSum) * safeTotal);
  const floored = exactShares.map((v) => Math.floor(v));
  let remainder = safeTotal - floored.reduce((s, n) => s + n, 0);

  const byFraction = exactShares
    .map((v, i) => ({ i, frac: v - floored[i] }))
    .sort((a, b) => b.frac - a.frac || a.i - b.i);

  let cursor = 0;
  while (remainder > 0 && byFraction.length > 0) {
    floored[byFraction[cursor % byFraction.length].i] += 1;
    remainder -= 1;
    cursor += 1;
  }

  return floored;
}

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

function deterministicHash(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

const MAJOR_DISTRICT_WEIGHTS: Record<string, number> = {
  lucknow: 2.1,
  'kanpur-nagar': 1.95,
  prayagraj: 1.95,
  varanasi: 1.85,
  agra: 1.85,
  ghaziabad: 1.8,
  gorakhpur: 1.75,
  meerut: 1.7,
  bareilly: 1.6,
  aligarh: 1.55,
  moradabad: 1.55,
  'gautam-buddha-nagar': 1.65,
  azamgarh: 1.55,
  jaunpur: 1.5,
  jhansi: 1.35,
  mathura: 1.35,
  ayodhya: 1.4,
  saharanpur: 1.45,
  muzaffarnagar: 1.35,
  bijnor: 1.35,
};

function getDistrictPopulationWeight(district: DistrictConfig): number {
  const major = MAJOR_DISTRICT_WEIGHTS[district.slug];
  if (major) return major;
  const h = deterministicHash(district.slug);
  return 0.72 + (h % 58) / 100; // deterministic 0.72 .. 1.29
}

function getCandidateAffinity(candidateId: CandidateId, district: DistrictConfig): number {
  const { slug, region } = district;

  const regionBoost: Record<CandidateId, Record<UpRegion, number>> = {
    akhilesh: {
      'Paschim UP': 0.92,
      Rohilkhand: 1.12,
      Braj: 1.18,
      Awadh: 1.14,
      Bundelkhand: 0.92,
      Purvanchal: 0.96,
    },
    yogi: {
      'Paschim UP': 1.05,
      Rohilkhand: 0.92,
      Braj: 1.08,
      Awadh: 0.96,
      Bundelkhand: 1.22,
      Purvanchal: 1.06,
    },
    mayawati: {
      'Paschim UP': 1.18,
      Rohilkhand: 0.96,
      Braj: 1.05,
      Awadh: 1.04,
      Bundelkhand: 1.08,
      Purvanchal: 0.95,
    },
    azad: {
      'Paschim UP': 1.52,
      Rohilkhand: 1.12,
      Braj: 0.88,
      Awadh: 0.85,
      Bundelkhand: 0.85,
      Purvanchal: 0.86,
    },
    aradhana: {
      'Paschim UP': 0.88,
      Rohilkhand: 0.94,
      Braj: 0.9,
      Awadh: 1.26,
      Bundelkhand: 1.02,
      Purvanchal: 0.95,
    },
    owaisi: {
      'Paschim UP': 1.22,
      Rohilkhand: 1.52,
      Braj: 0.78,
      Awadh: 0.92,
      Bundelkhand: 0.65,
      Purvanchal: 1.06,
    },
  };

  let factor = regionBoost[candidateId][region] ?? 1.0;

  if (candidateId === 'akhilesh' && ['etawah', 'mainpuri', 'kannauj', 'azamgarh', 'firozabad'].includes(slug)) {
    factor *= 1.38;
  } else if (candidateId === 'yogi' && ['gorakhpur', 'varanasi', 'ayodhya', 'mathura', 'jhansi', 'lucknow'].includes(slug)) {
    factor *= 1.34;
  } else if (candidateId === 'mayawati' && ['gautam-buddha-nagar', 'ambedkar-nagar', 'bijnor', 'bulandshahr'].includes(slug)) {
    factor *= 1.28;
  } else if (candidateId === 'azad' && ['saharanpur', 'bijnor', 'shamli', 'muzaffarnagar'].includes(slug)) {
    factor *= 1.45;
  } else if (candidateId === 'aradhana' && ['pratapgarh', 'rae-bareli', 'amethi'].includes(slug)) {
    factor *= 1.55;
  } else if (candidateId === 'owaisi' && ['moradabad', 'sambhal', 'rampur', 'meerut'].includes(slug)) {
    factor *= 1.4;
  }

  const jitter = 0.9 + (deterministicHash(`${candidateId}:${slug}`) % 21) / 100;
  return factor * jitter;
}

/**
 * Distributes the exact baseline sample votes from CANDIDATES (totaling 1,00,000)
 * deterministically across all 75 Uttar Pradesh districts.
 * Pure in-memory simulation; does not modify candidate or Firestore data.
 */
export function buildSimulatedDistrictBaseline(
  candidates: CandidateConfig[] = CANDIDATES,
  districts: DistrictConfig[] = UP_DISTRICTS,
): Record<string, { totalSimulatedVotes: number; candidateVotes: Record<CandidateId, number> }> {
  const bySlug: Record<
    string,
    { totalSimulatedVotes: number; candidateVotes: Record<CandidateId, number> }
  > = {};

  for (const d of districts) {
    bySlug[d.slug] = {
      totalSimulatedVotes: 0,
      candidateVotes: createEmptyCandidateVotesMap(),
    };
  }

  for (const candidate of candidates) {
    const weights = districts.map(
      (d) => getDistrictPopulationWeight(d) * getCandidateAffinity(candidate.id, d),
    );
    const allocated = allocateIntegerTotal(candidate.baselineVotes, weights);

    districts.forEach((d, idx) => {
      const count = allocated[idx] ?? 0;
      bySlug[d.slug].candidateVotes[candidate.id] = count;
      bySlug[d.slug].totalSimulatedVotes += count;
    });
  }

  return bySlug;
}

export const SIMULATED_DISTRICT_BASELINE = buildSimulatedDistrictBaseline();

export function buildDistrictDisplayStats(
  districts: DistrictConfig[],
  actualStatsBySlug: Record<string, DistrictStatRecord>,
  simulatedBaselineBySlug: Record<
    string,
    { totalSimulatedVotes: number; candidateVotes: Record<CandidateId, number> }
  > = SIMULATED_DISTRICT_BASELINE,
): Record<string, DistrictDisplayStat> {
  const result: Record<string, DistrictDisplayStat> = {};

  for (const d of districts) {
    const sim = simulatedBaselineBySlug[d.slug];
    const actual = actualStatsBySlug[d.slug];

    const simulatedCandidateVotes = sim
      ? { ...sim.candidateVotes }
      : createEmptyCandidateVotesMap();
    const verifiedCandidateVotes = actual
      ? { ...actual.candidateVotes }
      : createEmptyCandidateVotesMap();

    const candidateVotes = createEmptyCandidateVotesMap();
    let simulatedVotes = 0;
    let verifiedVotes = 0;

    for (const c of CANDIDATES) {
      const sv = Math.max(0, Math.floor(simulatedCandidateVotes[c.id] ?? 0));
      const vv = Math.max(0, Math.floor(verifiedCandidateVotes[c.id] ?? 0));
      simulatedCandidateVotes[c.id] = sv;
      verifiedCandidateVotes[c.id] = vv;
      candidateVotes[c.id] = sv + vv;
      simulatedVotes += sv;
      verifiedVotes += vv;
    }

    result[d.slug] = {
      districtSlug: d.slug,
      region: d.region,
      simulatedVotes,
      verifiedVotes,
      totalVotes: simulatedVotes + verifiedVotes,
      simulatedCandidateVotes,
      verifiedCandidateVotes,
      candidateVotes,
    };
  }

  return result;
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

export function getDistrictLeader(
  stat: Pick<DistrictStatRecord, 'totalVerifiedVotes' | 'candidateVotes'> | DistrictDisplayStat | undefined,
  minVotes: number = DISTRICT_LEAD_MIN_VOTES,
): {
  hasEnoughVotes: boolean;
  totalVotes: number;
  totalVerifiedVotes: number;
  leaderCandidateId: CandidateId | null;
} {
  const totalVotes = stat
    ? 'totalVotes' in stat
      ? stat.totalVotes
      : stat.totalVerifiedVotes
    : 0;
  const totalVerifiedVotes = stat
    ? 'verifiedVotes' in stat
      ? stat.verifiedVotes
      : stat.totalVerifiedVotes
    : 0;

  if (!stat || totalVotes < minVotes) {
    return {
      hasEnoughVotes: false,
      totalVotes,
      totalVerifiedVotes,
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
    totalVotes,
    totalVerifiedVotes,
    leaderCandidateId: !tied && topCount > 0 ? topCid : null,
  };
}

export function computePartyDistrictLeads(
  districts: DistrictConfig[],
  statsBySlug: Record<string, DistrictStatRecord | DistrictDisplayStat>,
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
