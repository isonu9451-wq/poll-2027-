import crypto from 'node:crypto';
import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_UP_CANDIDATES } from './candidatesSeed';
import {
  buildVoteSubmissionPayload,
  calculateCandidateRankings,
  deriveVoterKey,
  isValidImageUrlOrPath,
  maskContactForDisplay,
  normalizeEmailAddress,
  normalizeIndianMobile,
  sha256Hex,
  slugifyCandidateName,
  type CandidateRecord,
} from './pollLogic';

function makeCandidate(
  id: number,
  name: string,
  party: string,
  partyShort: string,
  displayOrder: number,
  seededSampleVotes = 0,
  isActive = true,
): CandidateRecord {
  return {
    id,
    slug: slugifyCandidateName(name),
    name,
    party,
    partyShort,
    photoUrl: `/candidates/${slugifyCandidateName(name)}.jpg`,
    photoAttribution: 'Wikimedia Commons',
    shortBio: `${name} public profile`,
    politicalBackground: 'Uttar Pradesh public representative',
    previousPositions: ['MLA'],
    achievements: ['Constituency representation'],
    constituency: 'Uttar Pradesh',
    isActive,
    displayOrder,
    seededSampleVotes,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
}

const cmCandidates: CandidateRecord[] = INITIAL_UP_CANDIDATES.map((c, idx) =>
  makeCandidate(
    idx + 1,
    c.name,
    c.party,
    c.partyShort,
    c.displayOrder,
    c.seededSampleVotes,
    true,
  ),
);

const unseededCandidates: CandidateRecord[] = INITIAL_UP_CANDIDATES.map((c, idx) =>
  makeCandidate(idx + 1, c.name, c.party, c.partyShort, c.displayOrder, 0, true),
);

test('INITIAL_UP_CANDIDATES contains strictly the 4 requested UP CM candidates', () => {
  assert.equal(cmCandidates.length, 4);
  assert.deepEqual(
    cmCandidates.map((c) => c.name),
    ['Yogi Adityanath', 'Akhilesh Yadav', 'Mayawati', 'Chandrashekhar Azad'],
  );
});

test('unseeded candidates handle zero votes deterministically without fake percentages', () => {
  const result = calculateCandidateRankings(unseededCandidates, {});
  assert.equal(result.totalVotes, 0);
  assert.equal(result.totalSeededVotes, 0);
  assert.equal(result.totalVerifiedVotes, 0);
  assert.equal(result.ranked.length, 4);
  assert.equal(result.topThree.length, 3);
  assert.equal(result.remaining.length, 1);
  assert.equal(result.topThree[0].name, 'Yogi Adityanath');
  assert.equal(result.topThree[0].percentage, 0);
  assert.equal(result.remaining[0].name, 'Chandrashekhar Azad');
  assert.equal(result.remaining[0].rank, 4);
});

test('seeded CM candidates start at 100,000 sample votes (35k / 45k / 10k / 10k) and preserve verified increments', () => {
  const initial = calculateCandidateRankings(cmCandidates, {});
  assert.equal(initial.totalSeededVotes, 100000);
  assert.equal(initial.totalVerifiedVotes, 0);
  assert.equal(initial.totalVotes, 100000);
  assert.deepEqual(
    initial.ranked.map((c) => [c.name, c.rank, c.votes, c.percentage]),
    [
      ['Akhilesh Yadav', 1, 45000, 45.0],
      ['Yogi Adityanath', 2, 35000, 35.0],
      ['Mayawati', 3, 10000, 10.0],
      ['Chandrashekhar Azad', 4, 10000, 10.0],
    ],
  );

  // Preserve genuine verified votes already recorded in database without overwriting them
  const withGenuineVotes = calculateCandidateRankings(cmCandidates, {
    1: 1,
    2: 7,
    3: 2,
    4: 1,
  });
  assert.equal(withGenuineVotes.totalSeededVotes, 100000);
  assert.equal(withGenuineVotes.totalVerifiedVotes, 11);
  assert.equal(withGenuineVotes.totalVotes, 100011);
  assert.equal(withGenuineVotes.ranked[0].votes, 45007);
  assert.equal(withGenuineVotes.ranked[0].seededVotes, 45000);
  assert.equal(withGenuineVotes.ranked[0].verifiedVotes, 7);
  assert.equal(withGenuineVotes.ranked[3].votes, 10001);
  assert.equal(withGenuineVotes.ranked[3].verifiedVotes, 1);
});

test('normalizeIndianMobile and normalizeEmailAddress validate & normalize contacts', () => {
  assert.equal(normalizeIndianMobile('+91 98765-43210'), '9876543210');
  assert.equal(normalizeIndianMobile('09876543210'), '9876543210');
  assert.equal(normalizeIndianMobile('5876543210'), null);

  assert.equal(normalizeEmailAddress('  Voter.UP@Example.COM '), 'voter.up@example.com');
  assert.equal(normalizeEmailAddress('invalid-email'), null);
});

test('sha256Hex matches Node crypto SHA-256 and derives deterministic email voterKeys', () => {
  const email = 'voter.up@example.com';
  const expectedHex = crypto.createHash('sha256').update(email).digest('hex');
  assert.equal(sha256Hex(email), expectedHex);
  assert.equal(deriveVoterKey('email', email), `e_${expectedHex.slice(0, 48)}`);
  assert.equal(deriveVoterKey('mobile', '9876543210'), '9876543210');
  assert.equal(maskContactForDisplay('mobile', '9876543210'), '+91 98••••3210');
  assert.equal(maskContactForDisplay('email', email), 'vo•••@example.com');
});

test('buildVoteSubmissionPayload builds mobile and email payloads cleanly', () => {
  const mobilePayload = buildVoteSubmissionPayload({
    contactType: 'mobile',
    contactInput: '+91 98765-43210',
    candidateId: 2,
    candidateName: 'Akhilesh Yadav',
  });
  assert.deepEqual(mobilePayload, {
    voterKey: '9876543210',
    contactType: 'mobile',
    contactValue: '9876543210',
    mobileNumber: '9876543210',
    emailAddress: '',
    candidateId: '2',
    candidateName: 'Akhilesh Yadav',
    pollId: 'up-2027',
  });

  const emailPayload = buildVoteSubmissionPayload({
    contactType: 'email',
    contactInput: 'Test@Example.com',
    candidateId: 1,
    candidateName: 'Yogi Adityanath',
  });
  assert.ok(emailPayload);
  assert.equal(emailPayload.contactType, 'email');
  assert.equal(emailPayload.contactValue, 'test@example.com');
  assert.equal(emailPayload.emailAddress, 'test@example.com');
  assert.equal(emailPayload.mobileNumber, '');
  assert.match(emailPayload.voterKey, /^e_[a-f0-9]{48}$/);
});

test('isValidImageUrlOrPath permits local candidate/upload paths and https URLs, rejects scripts', () => {
  assert.equal(isValidImageUrlOrPath('/candidates/yogi-adityanath.jpg'), true);
  assert.equal(isValidImageUrlOrPath('/uploads/abc.png'), true);
  assert.equal(isValidImageUrlOrPath('/candidates/../secret.txt'), false);
  assert.equal(isValidImageUrlOrPath('javascript:alert(1)'), false);
});
