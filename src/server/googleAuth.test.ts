import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GoogleAuthError,
  mintVoteProofId,
  verifyGoogleIdToken,
} from './googleAuth';

const SAMPLE_CLIENT_ID = '1234567890-sample.apps.googleusercontent.com';
const FAKE_JWT = 'eyJhbGciOiJSUzI1NiJ9.eyJzdWIiOiIxMDk4NzY1NDMyMTA5ODc2NTQzMjEifQ.sig';

test('verifyGoogleIdToken accepts valid verified Google payload', async () => {
  const identity = await verifyGoogleIdToken(
    FAKE_JWT,
    SAMPLE_CLIENT_ID,
    async () => ({
      iss: 'https://accounts.google.com',
      aud: SAMPLE_CLIENT_ID,
      sub: '109876543210987654321',
      email: 'citizen@example.com',
      email_verified: true,
      name: 'Citizen Voter',
      iat: 1000,
      exp: 2000,
    }),
  );

  assert.equal(identity.googleSub, '109876543210987654321');
  assert.equal(identity.email, 'citizen@example.com');
  assert.equal(identity.name, 'Citizen Voter');
});

test('verifyGoogleIdToken rejects unconfigured client ID, malformed token, unverified email, and invalid sub', async () => {
  await assert.rejects(
    () => verifyGoogleIdToken(FAKE_JWT, ''),
    (err: unknown) => err instanceof GoogleAuthError && err.status === 503,
  );

  await assert.rejects(
    () => verifyGoogleIdToken('not-a-jwt', SAMPLE_CLIENT_ID),
    (err: unknown) => err instanceof GoogleAuthError && err.status === 400,
  );

  await assert.rejects(
    () =>
      verifyGoogleIdToken(FAKE_JWT, SAMPLE_CLIENT_ID, async () => ({
        iss: 'https://accounts.google.com',
        aud: SAMPLE_CLIENT_ID,
        sub: '109876543210987654321',
        email: 'unverified@example.com',
        email_verified: false,
        iat: 1000,
        exp: 2000,
      })),
    (err: unknown) => err instanceof GoogleAuthError && err.code === 'GOOGLE_EMAIL_UNVERIFIED',
  );

  await assert.rejects(
    () =>
      verifyGoogleIdToken(FAKE_JWT, SAMPLE_CLIENT_ID, async () => ({
        iss: 'https://accounts.google.com',
        aud: SAMPLE_CLIENT_ID,
        sub: 'non-numeric-sub',
        email: 'voter@example.com',
        email_verified: true,
        iat: 1000,
        exp: 2000,
      })),
    (err: unknown) => err instanceof GoogleAuthError && err.code === 'GOOGLE_SUB_INVALID',
  );
});

test('mintVoteProofId produces unique URL-safe IDs matching firestore.rules constraints', () => {
  const p1 = mintVoteProofId({
    googleSub: '109876543210987654321',
    candidateId: 'akhilesh',
    districtSlug: 'lucknow',
  });
  const p2 = mintVoteProofId({
    googleSub: '109876543210987654321',
    candidateId: 'akhilesh',
    districtSlug: 'lucknow',
  });

  assert.notEqual(p1, p2);
  assert.match(p1, /^[a-zA-Z0-9_-]{16,64}$/);
  assert.match(p2, /^[a-zA-Z0-9_-]{16,64}$/);
});
