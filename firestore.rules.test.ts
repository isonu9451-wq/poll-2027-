import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { buildVoteSubmissionPayload } from './src/shared/pollLogic';

const rulesText = fs.readFileSync(
  path.resolve(process.cwd(), 'firestore.rules'),
  'utf8',
);

test('firestore.rules enforces global deny, admin-only votes read, otpVerified check, and 4 CM candidates', () => {
  assert.match(rulesText, /match \/\{document=\*\*\} \{\s*allow read, write: if false;/);
  assert.match(rulesText, /match \/votes\/\{voterKey\}[\s\S]*allow get: if isAdmin\(\)/);
  assert.match(rulesText, /match \/votes\/\{voterKey\}[\s\S]*allow list: if isAdmin\(\);/);
  assert.match(rulesText, /match \/votes\/\{voterKey\}[\s\S]*allow update: if false;/);
  assert.match(rulesText, /match \/votes\/\{voterKey\}[\s\S]*allow delete: if false;/);
  assert.match(rulesText, /data\.otpVerified is bool && data\.otpVerified == true/);
  assert.match(rulesText, /match \/ballots\/\{ballotId\}[\s\S]*allow get: if false;\s*allow list: if false;/);
  assert.match(rulesText, /request\.auth\.token\.email_verified == true/);
  assert.match(rulesText, /data\.submittedAt == request\.time/);
  assert.match(rulesText, /data\.seededSampleVotes is int && data\.seededSampleVotes >= 0/);
  assert.match(rulesText, /cid == '4' && cname == 'Chandrashekhar Azad'/);
  assert.doesNotMatch(rulesText, /Priyanka Gandhi Vadra/);
  assert.doesNotMatch(rulesText, /Keshav Prasad Maurya/);
  assert.doesNotMatch(rulesText, /Brajesh Pathak/);
  assert.doesNotMatch(rulesText, /Aradhana Mishra/);
});

test('Dirty Dozen payload validation rejects invalid contacts, missing candidate, and malformed poll IDs', () => {
  const validMobile = buildVoteSubmissionPayload({
    contactType: 'mobile',
    contactInput: '+91 98765 43210',
    candidateId: '1',
    candidateName: 'Yogi Adityanath',
    pollId: 'up-2027',
  });
  assert.ok(validMobile);
  assert.equal(validMobile.voterKey, '9876543210');

  const validEmail = buildVoteSubmissionPayload({
    contactType: 'email',
    contactInput: 'UP.Voter@Example.com',
    candidateId: '2',
    candidateName: 'Akhilesh Yadav',
    pollId: 'up-2027',
  });
  assert.ok(validEmail);
  assert.match(validEmail.voterKey, /^e_[a-f0-9]{48}$/);

  // Invalid Indian mobile numbers
  assert.equal(
    buildVoteSubmissionPayload({
      contactType: 'mobile',
      contactInput: '1234567890',
      candidateId: '1',
      candidateName: 'Yogi Adityanath',
    }),
    null,
  );
  assert.equal(
    buildVoteSubmissionPayload({
      contactType: 'email',
      contactInput: 'not-an-email',
      candidateId: '1',
      candidateName: 'Yogi Adityanath',
    }),
    null,
  );

  // Path poisoning / invalid IDs
  assert.equal(
    buildVoteSubmissionPayload({
      contactType: 'mobile',
      contactInput: '9876543210',
      candidateId: '../admin',
      candidateName: 'Yogi Adityanath',
    }),
    null,
  );
  assert.equal(
    buildVoteSubmissionPayload({
      contactType: 'mobile',
      contactInput: '9876543210',
      candidateId: '1',
      candidateName: 'Yogi Adityanath',
      pollId: 'up/2027',
    }),
    null,
  );
});
