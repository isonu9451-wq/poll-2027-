import test from 'node:test';
import assert from 'node:assert/strict';
import { CANDIDATES } from '../config/candidates';
import { DISTRICT_BY_SLUG, UP_DISTRICTS, UP_REGIONS } from '../config/districts';
import {
  allocateIntegerTotal,
  allocatePercentagesTo100,
  buildDistrictDisplayStats,
  buildSimulatedDistrictBaseline,
  calculateCandidateStandings,
  computePartyDistrictLeads,
  createEmptyCandidateVotesMap,
  DISTRICT_LEAD_MIN_VOTES,
  getDistrictLeader,
  SIMULATED_DISTRICT_BASELINE,
  validateVoteSubmissionInput,
} from './pollMath';

test('config has 6 candidates and all 75 unique UP districts across 6 regions', () => {
  assert.equal(CANDIDATES.length, 6);
  assert.equal(UP_DISTRICTS.length, 75);
  assert.equal(UP_REGIONS.length, 6);

  const slugs = new Set(UP_DISTRICTS.map((d) => d.slug));
  assert.equal(slugs.size, 75);
  assert.ok(DISTRICT_BY_SLUG['lucknow']);
  assert.ok(DISTRICT_BY_SLUG['varanasi']);
  assert.ok(DISTRICT_BY_SLUG['gautam-buddha-nagar']);

  for (const c of CANDIDATES) {
    assert.ok(c.name.en.length > 0 && c.name.hi.length > 0);
    assert.ok(c.party.length > 0);
    assert.ok(c.photoUrl.startsWith('/images/'));
  }
});

test('allocateIntegerTotal distributes exact integer sums across weighted buckets', () => {
  const allocated = allocateIntegerTotal(100000, [1.5, 2.3, 0.8, 1.0, 3.1]);
  assert.equal(
    allocated.reduce((s, n) => s + n, 0),
    100000,
  );
  for (const n of allocated) {
    assert.equal(Number.isInteger(n), true);
    assert.ok(n > 0);
  }
});

test('simulated district baseline sums strictly to 1,00,000 and preserves each candidate baselineVotes', () => {
  const baseline = buildSimulatedDistrictBaseline(CANDIDATES, UP_DISTRICTS);
  assert.equal(Object.keys(baseline).length, 75);

  let grandTotal = 0;
  const candidateSums = createEmptyCandidateVotesMap();

  for (const district of UP_DISTRICTS) {
    const entry = baseline[district.slug];
    assert.ok(entry);
    assert.ok(entry.totalSimulatedVotes >= 50);

    let districtSum = 0;
    for (const c of CANDIDATES) {
      const val = entry.candidateVotes[c.id];
      assert.equal(Number.isInteger(val), true);
      assert.ok(val >= 0);
      districtSum += val;
      candidateSums[c.id] += val;
    }
    assert.equal(districtSum, entry.totalSimulatedVotes);
    grandTotal += entry.totalSimulatedVotes;
  }

  assert.equal(grandTotal, 100000);
  for (const c of CANDIDATES) {
    assert.equal(candidateSums[c.id], c.baselineVotes);
  }
});

test('buildDistrictDisplayStats separates simulated baseline from actual verified votes cleanly', () => {
  const verifiedMap = createEmptyCandidateVotesMap();
  verifiedMap.akhilesh = 2;

  const merged = buildDistrictDisplayStats(
    UP_DISTRICTS,
    {
      lucknow: {
        districtSlug: 'lucknow',
        region: 'Awadh',
        totalVerifiedVotes: 2,
        candidateVotes: verifiedMap,
      },
    },
    SIMULATED_DISTRICT_BASELINE,
  );

  const lucknow = merged['lucknow'];
  const simLucknow = SIMULATED_DISTRICT_BASELINE['lucknow'];
  assert.equal(lucknow.simulatedVotes, simLucknow.totalSimulatedVotes);
  assert.equal(lucknow.verifiedVotes, 2);
  assert.equal(lucknow.totalVotes, simLucknow.totalSimulatedVotes + 2);
  assert.equal(lucknow.verifiedCandidateVotes.akhilesh, 2);
  assert.equal(
    lucknow.candidateVotes.akhilesh,
    simLucknow.candidateVotes.akhilesh + 2,
  );

  let totalSimulatedAll = 0;
  let totalVerifiedAll = 0;
  for (const d of UP_DISTRICTS) {
    totalSimulatedAll += merged[d.slug].simulatedVotes;
    totalVerifiedAll += merged[d.slug].verifiedVotes;
  }
  assert.equal(totalSimulatedAll, 100000);
  assert.equal(totalVerifiedAll, 2);
});

test('allocatePercentagesTo100 sums strictly to 100.0 for arbitrary counts', () => {
  const cases = [
    [34200, 33800, 14600, 9200, 4800, 3400],
    [1, 1, 1],
    [10, 20, 30, 40, 50, 60],
    [100001, 0, 0, 0, 0, 0],
  ];

  for (const counts of cases) {
    const pcts = allocatePercentagesTo100(counts);
    const sumTenths = pcts.reduce((acc, p) => acc + Math.round(p * 10), 0);
    assert.equal(sumTenths, 1000);
  }

  assert.deepEqual(allocatePercentagesTo100([0, 0, 0]), [0, 0, 0]);
});

test('calculateCandidateStandings ranks candidates dynamically from baseline + verified votes', () => {
  const initial = calculateCandidateStandings(CANDIDATES, {});
  assert.equal(initial.totalBaselineVotes, 100000);
  assert.equal(initial.totalVerifiedVotes, 0);
  assert.equal(initial.standings[0].id, 'akhilesh');
  assert.equal(initial.standings[0].rank, 1);

  const flipped = calculateCandidateStandings(CANDIDATES, { yogi: 600 });
  assert.equal(flipped.totalVerifiedVotes, 600);
  assert.equal(flipped.totalVotes, 100600);
  assert.equal(flipped.standings[0].id, 'yogi');
  assert.equal(flipped.standings[0].rank, 1);
  assert.equal(flipped.standings[1].id, 'akhilesh');
  assert.equal(flipped.standings[1].rank, 2);
});

test('validateVoteSubmissionInput enforces candidate allowlist, age 18-99, and 75 districts', () => {
  const valid = validateVoteSubmissionInput({
    candidateId: 'yogi',
    age: 18,
    districtSlug: 'lucknow',
  });
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.region, 'Awadh');
    assert.equal(valid.age, 18);
  }

  assert.equal(
    validateVoteSubmissionInput({ candidateId: 'yogi', age: 99, districtSlug: 'jhansi' }).ok,
    true,
  );
  assert.equal(
    validateVoteSubmissionInput({ candidateId: 'yogi', age: 17, districtSlug: 'lucknow' }).ok,
    false,
  );
  assert.equal(
    validateVoteSubmissionInput({ candidateId: 'yogi', age: 100, districtSlug: 'lucknow' }).ok,
    false,
  );
  assert.equal(
    validateVoteSubmissionInput({ candidateId: 'yogi', age: 25.5, districtSlug: 'lucknow' }).ok,
    false,
  );
  assert.equal(
    validateVoteSubmissionInput({ candidateId: 'unknown', age: 25, districtSlug: 'lucknow' }).ok,
    false,
  );
  assert.equal(
    validateVoteSubmissionInput({ candidateId: 'akhilesh', age: 25, districtSlug: 'mumbai' }).ok,
    false,
  );
});

test('district leader threshold requires 50+ votes and suppresses ties', () => {
  const underMap = createEmptyCandidateVotesMap();
  underMap.akhilesh = DISTRICT_LEAD_MIN_VOTES - 1;
  const under = getDistrictLeader({
    districtSlug: 'lucknow',
    region: 'Awadh',
    totalVerifiedVotes: DISTRICT_LEAD_MIN_VOTES - 1,
    candidateVotes: underMap,
  });
  assert.equal(under.hasEnoughVotes, false);
  assert.equal(under.leaderCandidateId, null);

  const validMap = createEmptyCandidateVotesMap();
  validMap.yogi = 30;
  validMap.akhilesh = 20;
  const valid = getDistrictLeader({
    districtSlug: 'gorakhpur',
    region: 'Purvanchal',
    totalVerifiedVotes: 50,
    candidateVotes: validMap,
  });
  assert.equal(valid.hasEnoughVotes, true);
  assert.equal(valid.leaderCandidateId, 'yogi');

  const tieMap = createEmptyCandidateVotesMap();
  tieMap.yogi = 25;
  tieMap.akhilesh = 25;
  const tied = getDistrictLeader({
    districtSlug: 'varanasi',
    region: 'Purvanchal',
    totalVerifiedVotes: 50,
    candidateVotes: tieMap,
  });
  assert.equal(tied.hasEnoughVotes, true);
  assert.equal(tied.leaderCandidateId, null);

  const partyLeads = computePartyDistrictLeads(UP_DISTRICTS, {
    lucknow: {
      districtSlug: 'lucknow',
      region: 'Awadh',
      totalVerifiedVotes: 49,
      candidateVotes: underMap,
    },
    gorakhpur: {
      districtSlug: 'gorakhpur',
      region: 'Purvanchal',
      totalVerifiedVotes: 50,
      candidateVotes: validMap,
    },
  });
  assert.equal(partyLeads.length, 1);
  assert.equal(partyLeads[0].candidate.id, 'yogi');
  assert.equal(partyLeads[0].districtsLed, 1);
});
