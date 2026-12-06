export const DEFAULT_POLL_ID = 'up-2027';

export interface CandidateRecord {
  id: number;
  docId?: string;
  slug: string;
  name: string;
  party: string;
  partyShort: string;
  photoUrl: string;
  photoAttribution: string;
  shortBio: string;
  politicalBackground: string;
  previousPositions: string[];
  achievements: string[];
  constituency: string;
  isActive: boolean;
  displayOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface RankedCandidate extends CandidateRecord {
  votes: number;
  percentage: number;
  rank: number;
}

export interface PollSettings {
  pollId: string;
  title: string;
  subtitle: string;
  isOpen: boolean;
  updatedAt: string;
}

export interface PollResponse {
  settings: PollSettings;
  totalVotes: number;
  lastUpdated: string;
  topThree: RankedCandidate[];
  remaining: RankedCandidate[];
  candidates: RankedCandidate[];
  seededInFirestore?: boolean;
}

export interface VoteSubmissionPayload {
  mobileNumber: string;
  candidateId: string;
  candidateName: string;
  pollId: string;
}

export function calculateCandidateRankings(
  candidates: CandidateRecord[],
  voteCounts: Record<number, number>,
  includeInactive = false,
): {
  totalVotes: number;
  topThree: RankedCandidate[];
  remaining: RankedCandidate[];
  ranked: RankedCandidate[];
} {
  const eligible = includeInactive
    ? [...candidates]
    : candidates.filter((c) => c.isActive);

  const totalVotes = eligible.reduce((sum, c) => {
    const count = Math.max(0, Math.floor(voteCounts[c.id] ?? 0));
    return sum + count;
  }, 0);

  const withVotes = eligible.map((c) => {
    const votes = Math.max(0, Math.floor(voteCounts[c.id] ?? 0));
    const percentage =
      totalVotes > 0 ? Number(((votes / totalVotes) * 100).toFixed(1)) : 0;
    return {
      ...c,
      votes,
      percentage,
      rank: 0,
    };
  });

  withVotes.sort((a, b) => {
    if (b.votes !== a.votes) {
      return b.votes - a.votes;
    }
    if (a.displayOrder !== b.displayOrder) {
      return a.displayOrder - b.displayOrder;
    }
    return a.id - b.id;
  });

  const ranked = withVotes.map((item, idx) => ({
    ...item,
    rank: idx + 1,
  }));

  return {
    totalVotes,
    topThree: ranked.slice(0, 3),
    remaining: ranked.slice(3),
    ranked,
  };
}

export function filterCandidates(
  candidates: RankedCandidate[],
  query: string,
): RankedCandidate[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) {
    return candidates;
  }
  return candidates.filter((c) => {
    return (
      c.name.toLowerCase().includes(normalized) ||
      c.party.toLowerCase().includes(normalized) ||
      c.partyShort.toLowerCase().includes(normalized) ||
      c.constituency.toLowerCase().includes(normalized)
    );
  });
}

export function normalizeIndianMobile(input: string): string | null {
  const digitsOnly = input.replace(/[\s\-().+]/g, '');
  let tenDigits = digitsOnly;
  if (tenDigits.length === 12 && tenDigits.startsWith('91')) {
    tenDigits = tenDigits.slice(2);
  } else if (tenDigits.length === 11 && tenDigits.startsWith('0')) {
    tenDigits = tenDigits.slice(1);
  }
  if (!/^[6-9]\d{9}$/.test(tenDigits)) {
    return null;
  }
  return tenDigits;
}

export function buildVoteSubmissionPayload(params: {
  mobileInput: string;
  candidateId: string | number;
  candidateName: string;
  pollId?: string;
}): VoteSubmissionPayload | null {
  const mobileNumber = normalizeIndianMobile(params.mobileInput);
  const candidateId = String(params.candidateId || '').trim();
  const candidateName = params.candidateName.trim();
  const pollId = (params.pollId || DEFAULT_POLL_ID).trim();

  if (
    !mobileNumber ||
    !/^[a-zA-Z0-9_-]{1,64}$/.test(candidateId) ||
    candidateName.length < 2 ||
    candidateName.length > 120 ||
    !/^[a-zA-Z0-9_-]{2,64}$/.test(pollId)
  ) {
    return null;
  }

  return {
    mobileNumber,
    candidateId,
    candidateName,
    pollId,
  };
}

export function isValidImageUrlOrPath(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) {
    return false;
  }
  if (trimmed.startsWith('/candidates/') || trimmed.startsWith('/uploads/')) {
    return !trimmed.includes('..');
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function slugifyCandidateName(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
