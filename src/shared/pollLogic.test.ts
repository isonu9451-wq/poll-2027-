import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildVoteSubmissionPayload,
  calculateCandidateRankings,
  filterCandidates,
  isValidImageUrlOrPath,
  normalizeIndianMobile,
  slugifyCandidateName,
  type CandidateRecord,
} from './pollLogic';

function makeCandidate(
  id: number,
  name: string,
  party: string,
  partyShort: string,
  displayOrder: number,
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
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
}

const sampleCandidates: CandidateRecord[] = [
  makeCandidate(1, 'Yogi Adityanath', 'Bharatiya Janata Party (BJP)', 'BJP', 1),
  makeCandidate(2, 'Akhilesh Yadav', 'Samajwadi Party (SP)', 'SP', 2),
  makeCandidate(3, 'Mayawati', 'Bahujan Samaj Party (BSP)', 'BSP', 3),
  makeCandidate(4, 'Priyanka Gandhi Vadra', 'Indian National Congress', 'INC', 4),
  makeCandidate(5, 'Chandrashekhar Azad', 'Azad Samaj Party (Kanshi Ram)', 'ASP', 5),
  makeCandidate(6, 'Inactive Candidate', 'Independent', 'IND', 6, false),
];

test('handles zero votes deterministically without fake percentages', () => {
  const result = calculateCandidateRankings(sampleCandidates, {});
  assert.equal(result.totalVotes, 0);
  assert.equal(result.ranked.length, 5);
  assert.equal(result.topThree.length, 3);
  assert.equal(result.remaining.length, 2);
  assert.equal(result.topThree[0].name, 'Yogi Adityanath');
  assert.equal(result.topThree[0].percentage, 0);
  assert.equal(result.topThree[0].votes, 0);
});

test('dynamically recalculates rankings and promotes candidate into top three', () => {
  const result = calculateCandidateRankings(sampleCandidates, {
    1: 40,
    2: 30,
    3: 10,
    4: 20,
    5: 0,
  });

  assert.equal(result.totalVotes, 100);
  assert.equal(result.topThree[0].name, 'Yogi Adityanath');
  assert.equal(result.topThree[0].rank, 1);
  assert.equal(result.topThree[0].percentage, 40.0);

  assert.equal(result.topThree[1].name, 'Akhilesh Yadav');
  assert.equal(result.topThree[1].rank, 2);
  assert.equal(result.topThree[1].percentage, 30.0);

  assert.equal(result.topThree[2].name, 'Priyanka Gandhi Vadra');
  assert.equal(result.topThree[2].rank, 3);
  assert.equal(result.topThree[2].percentage, 20.0);

  assert.equal(result.remaining[0].name, 'Mayawati');
  assert.equal(result.remaining[0].rank, 4);
  assert.equal(result.remaining[0].percentage, 10.0);
});

test('filterCandidates matches name, party, or party acronym', () => {
  const { ranked } = calculateCandidateRankings(sampleCandidates, { 1: 5, 2: 10 });
  assert.equal(filterCandidates(ranked, 'akhilesh').length, 1);
  assert.equal(filterCandidates(ranked, 'congress').length, 1);
  assert.equal(filterCandidates(ranked, 'bjp').length, 1);
  assert.equal(filterCandidates(ranked, 'nonexistent').length, 0);
});

test('normalizeIndianMobile validates and normalizes 10-digit Indian numbers', () => {
  assert.equal(normalizeIndianMobile('+91 98765-43210'), '9876543210');
  assert.equal(normalizeIndianMobile('09876543210'), '9876543210');
  assert.equal(normalizeIndianMobile('9876543210'), '9876543210');
  assert.equal(normalizeIndianMobile('5876543210'), null);
  assert.equal(normalizeIndianMobile('98765'), null);
});

test('isValidImageUrlOrPath permits local candidate/upload paths and https URLs, rejects scripts', () => {
  assert.equal(isValidImageUrlOrPath('/candidates/yogi-adityanath.jpg'), true);
  assert.equal(isValidImageUrlOrPath('/uploads/abc.png'), true);
  assert.equal(isValidImageUrlOrPath('/candidates/../secret.txt'), false);
  assert.equal(isValidImageUrlOrPath('javascript:alert(1)'), false);
  assert.equal(isValidImageUrlOrPath('data:text/html,<script>'), false);
});

test('buildVoteSubmissionPayload normalizes mobile and enforces valid candidate and poll IDs', () => {
  assert.deepEqual(
    buildVoteSubmissionPayload({
      mobileInput: '09876543210',
      candidateId: 2,
      candidateName: 'Akhilesh Yadav',
    }),
    {
      mobileNumber: '9876543210',
      candidateId: '2',
      candidateName: 'Akhilesh Yadav',
      pollId: 'up-2027',
    },
  );
  assert.equal(
    buildVoteSubmissionPayload({
      mobileInput: '12345',
      candidateId: 2,
      candidateName: 'Akhilesh Yadav',
    }),
    null,
  );
});
