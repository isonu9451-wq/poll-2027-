export const DEFAULT_POLL_ID = 'up-2027';

export type VoterContactType = 'mobile' | 'email';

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
  seededSampleVotes?: number;
  createdAt: string;
  updatedAt: string;
}

export interface RankedCandidate extends CandidateRecord {
  votes: number;
  seededVotes: number;
  verifiedVotes: number;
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
  totalSeededVotes: number;
  totalVerifiedVotes: number;
  lastUpdated: string;
  topThree: RankedCandidate[];
  remaining: RankedCandidate[];
  candidates: RankedCandidate[];
  seededInFirestore?: boolean;
}

export interface VoteSubmissionPayload {
  voterKey: string;
  contactType: VoterContactType;
  contactValue: string;
  mobileNumber: string;
  emailAddress: string;
  candidateId: string;
  candidateName: string;
  pollId: string;
}

/**
 * Pure synchronous SHA-256 returning lowercase hex.
 * Used identically across browser & Node so email voterKeys are deterministic and path-safe.
 */
export function sha256Hex(input: string): string {
  const bytes = new TextEncoder().encode(input);
  const K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1,
    0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3,
    0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786,
    0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147,
    0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13,
    0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b,
    0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a,
    0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
    0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ]);
  const H = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c,
    0x1f83d9ab, 0x5be0cd19,
  ]);

  const bitLen = bytes.length * 8;
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(bytes);
  padded[bytes.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);

  const w = new Uint32Array(64);
  const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    H[0] = (H[0] + a) >>> 0;
    H[1] = (H[1] + b) >>> 0;
    H[2] = (H[2] + c) >>> 0;
    H[3] = (H[3] + d) >>> 0;
    H[4] = (H[4] + e) >>> 0;
    H[5] = (H[5] + f) >>> 0;
    H[6] = (H[6] + g) >>> 0;
    H[7] = (H[7] + h) >>> 0;
  }

  return Array.from(H)
    .map((x) => x.toString(16).padStart(8, '0'))
    .join('');
}

export function calculateCandidateRankings(
  candidates: CandidateRecord[],
  verifiedVoteCounts: Record<number, number>,
  includeInactive = false,
): {
  totalVotes: number;
  totalSeededVotes: number;
  totalVerifiedVotes: number;
  topThree: RankedCandidate[];
  remaining: RankedCandidate[];
  ranked: RankedCandidate[];
} {
  const eligible = includeInactive
    ? [...candidates]
    : candidates.filter((c) => c.isActive);

  let totalSeededVotes = 0;
  let totalVerifiedVotes = 0;

  for (const c of eligible) {
    totalSeededVotes += Math.max(0, Math.floor(c.seededSampleVotes ?? 0));
    totalVerifiedVotes += Math.max(0, Math.floor(verifiedVoteCounts[c.id] ?? 0));
  }

  const totalVotes = totalSeededVotes + totalVerifiedVotes;

  const withVotes = eligible.map((c) => {
    const seededVotes = Math.max(0, Math.floor(c.seededSampleVotes ?? 0));
    const verifiedVotes = Math.max(
      0,
      Math.floor(verifiedVoteCounts[c.id] ?? 0),
    );
    const votes = seededVotes + verifiedVotes;
    const percentage =
      totalVotes > 0 ? Number(((votes / totalVotes) * 100).toFixed(1)) : 0;
    return {
      ...c,
      votes,
      seededVotes,
      verifiedVotes,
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
    totalSeededVotes,
    totalVerifiedVotes,
    topThree: ranked.slice(0, 3),
    remaining: ranked.slice(3),
    ranked,
  };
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

export function normalizeEmailAddress(input: string): string | null {
  const trimmed = input.trim().toLowerCase();
  if (
    trimmed.length < 5 ||
    trimmed.length > 160 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed)
  ) {
    return null;
  }
  return trimmed;
}

export function deriveVoterKey(
  contactType: VoterContactType,
  normalizedContact: string,
): string {
  if (contactType === 'mobile') {
    return normalizedContact;
  }
  return `e_${sha256Hex(normalizedContact).slice(0, 48)}`;
}

export function maskContactForDisplay(
  contactType: VoterContactType,
  normalizedContact: string,
): string {
  if (contactType === 'mobile') {
    return `+91 ${normalizedContact.slice(0, 2)}••••${normalizedContact.slice(-4)}`;
  }
  const [localPart, domain] = normalizedContact.split('@');
  if (!domain) return normalizedContact;
  const visible = localPart.slice(0, Math.min(2, localPart.length));
  return `${visible}•••@${domain}`;
}

export function buildVoteSubmissionPayload(params: {
  contactType: VoterContactType;
  contactInput: string;
  candidateId: string | number;
  candidateName: string;
  pollId?: string;
}): VoteSubmissionPayload | null {
  const normalizedContact =
    params.contactType === 'mobile'
      ? normalizeIndianMobile(params.contactInput)
      : normalizeEmailAddress(params.contactInput);
  const candidateId = String(params.candidateId || '').trim();
  const candidateName = params.candidateName.trim();
  const pollId = (params.pollId || DEFAULT_POLL_ID).trim();

  if (
    !normalizedContact ||
    !/^[a-zA-Z0-9_-]{1,64}$/.test(candidateId) ||
    candidateName.length < 2 ||
    candidateName.length > 120 ||
    !/^[a-zA-Z0-9_-]{2,64}$/.test(pollId)
  ) {
    return null;
  }

  return {
    voterKey: deriveVoterKey(params.contactType, normalizedContact),
    contactType: params.contactType,
    contactValue: normalizedContact,
    mobileNumber: params.contactType === 'mobile' ? normalizedContact : '',
    emailAddress: params.contactType === 'email' ? normalizedContact : '',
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
