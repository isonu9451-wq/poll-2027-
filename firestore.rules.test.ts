import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { validateVoteSubmissionInput } from './src/shared/pollMath';

const rulesText = fs.readFileSync(
  path.resolve(process.cwd(), 'firestore.rules'),
  'utf8',
);

test('firestore.rules enforces global deny, Google identity matching, and atomic multi-doc vote lock', () => {
  assert.match(rulesText, /match \/\{document=\*\*\} \{\s*allow read, write: if false;/);
  assert.match(rulesText, /request\.auth\.token\.firebase\.sign_in_provider == 'google\.com'/);
  assert.match(rulesText, /request\.auth\.token\.email_verified == true/);

  // Owner-only get (UID or legacy googleSub), admin-only list, immutable votes
  assert.match(rulesText, /match \/votes\/\{voteId\}[\s\S]*allow get: if isValidUid\(voteId\) && \([\s\S]*voteId == request\.auth\.uid \|\| voteId == currentGoogleSub\(\)/);
  assert.match(rulesText, /match \/votes\/\{voteId\}[\s\S]*allow list: if isAdmin\(\);/);
  assert.match(rulesText, /match \/votes\/\{voteId\}[\s\S]*allow create: if hasGoogleIdentity\(\) &&[\s\S]*voteId == request\.auth\.uid &&[\s\S]*hasNotVotedYet\(\)/);
  assert.match(rulesText, /match \/votes\/\{voteId\}[\s\S]*allow update: if false;/);
  assert.match(rulesText, /match \/votes\/\{voteId\}[\s\S]*allow delete: if false;/);

  // Atomic cross-document binding via existsAfter/getAfter keyed on Firebase UID
  assert.match(rulesText, /getAfter\(\/databases\/\$\(database\)\/documents\/candidates\/\$\(incoming\(\)\.candidateId\)\)\.data\.lastVoteId == request\.auth\.uid/);
  assert.match(rulesText, /getAfter\(\/databases\/\$\(database\)\/documents\/districtStats\/\$\(incoming\(\)\.districtSlug\)\)\.data\.lastVoteId == request\.auth\.uid/);

  // Strict server timestamps and age boundaries
  assert.match(rulesText, /data\.createdAt == request\.time/);
  assert.match(rulesText, /data\.updatedAt == request\.time/);
  assert.match(rulesText, /data\.age >= 18 &&\s*data\.age <= 99/);

  // 6 allowlisted candidates and 6 UP regions
  for (const cid of ['akhilesh', 'yogi', 'mayawati', 'azad', 'aradhana', 'owaisi']) {
    assert.ok(rulesText.includes(`'${cid}'`), `Missing candidate ${cid} in firestore.rules`);
  }
  for (const region of ['Paschim UP', 'Rohilkhand', 'Braj', 'Awadh', 'Bundelkhand', 'Purvanchal']) {
    assert.ok(rulesText.includes(`'${region}'`), `Missing region ${region} in firestore.rules`);
  }
});

test('Dirty Dozen payload validation rejects underage, invalid candidate, invalid district, and malformed types', () => {
  assert.equal(
    validateVoteSubmissionInput({ candidateId: 'akhilesh', age: 17, districtSlug: 'lucknow' }).ok,
    false,
  );
  assert.equal(
    validateVoteSubmissionInput({ candidateId: 'akhilesh', age: 120, districtSlug: 'lucknow' }).ok,
    false,
  );
  assert.equal(
    validateVoteSubmissionInput({ candidateId: '../admin', age: 24, districtSlug: 'lucknow' }).ok,
    false,
  );
  assert.equal(
    validateVoteSubmissionInput({ candidateId: 'yogi', age: 24, districtSlug: 'invalid/slug' }).ok,
    false,
  );
  assert.equal(
    validateVoteSubmissionInput({ candidateId: 'yogi', age: 'abc', districtSlug: 'lucknow' }).ok,
    false,
  );
  assert.equal(
    validateVoteSubmissionInput({ candidateId: 'aradhana', age: 31, districtSlug: 'pratapgarh' }).ok,
    true,
  );
});
