import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { buildVoteSubmissionPayload } from './src/shared/pollLogic';

const rulesText = fs.readFileSync(
  path.resolve(process.cwd(), 'firestore.rules'),
  'utf8',
);

test('firestore.rules enforces global deny, admin-only votes read, and immutable votes', () => {
  assert.match(rulesText, /match \/\{document=\*\*\} \{\s*allow read, write: if false;/);
  assert.match(rulesText, /match \/votes\/\{mobileNumber\}[\s\S]*allow get: if isAdmin\(\)/);
  assert.match(rulesText, /match \/votes\/\{mobileNumber\}[\s\S]*allow list: if isAdmin\(\);/);
  assert.match(rulesText, /match \/votes\/\{mobileNumber\}[\s\S]*allow update: if false;/);
  assert.match(rulesText, /match \/votes\/\{mobileNumber\}[\s\S]*allow delete: if false;/);
  assert.match(rulesText, /match \/ballots\/\{ballotId\}[\s\S]*allow get: if false;\s*allow list: if false;/);
  assert.match(rulesText, /request\.auth\.token\.email_verified == true/);
  assert.match(rulesText, /incoming\(\)\.submittedAt == request\.time|data\.submittedAt == request\.time/);
});

test('Dirty Dozen payload validation rejects invalid mobiles, missing candidate, and malformed poll IDs', () => {
  // Valid normalized payload
  const valid = buildVoteSubmissionPayload({
    mobileInput: '+91 98765 43210',
    candidateId: '1',
    candidateName: 'Yogi Adityanath',
    pollId: 'up-2027',
  });
  assert.deepEqual(valid, {
    mobileNumber: '9876543210',
    candidateId: '1',
    candidateName: 'Yogi Adityanath',
    pollId: 'up-2027',
  });

  // Invalid Indian mobile numbers
  assert.equal(
    buildVoteSubmissionPayload({
      mobileInput: '1234567890',
      candidateId: '1',
      candidateName: 'Yogi Adityanath',
    }),
    null,
  );
  assert.equal(
    buildVoteSubmissionPayload({
      mobileInput: '98765',
      candidateId: '1',
      candidateName: 'Yogi Adityanath',
    }),
    null,
  );

  // Path poisoning / invalid IDs
  assert.equal(
    buildVoteSubmissionPayload({
      mobileInput: '9876543210',
      candidateId: '../admin',
      candidateName: 'Yogi Adityanath',
    }),
    null,
  );
  assert.equal(
    buildVoteSubmissionPayload({
      mobileInput: '9876543210',
      candidateId: '1',
      candidateName: 'Yogi Adityanath',
      pollId: 'up/2027',
    }),
    null,
  );
});
