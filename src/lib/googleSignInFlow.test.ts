import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clearPendingGoogleRedirect,
  extractGoogleIdentityFromClaims,
  formatGoogleAuthError,
  generateClientVoteProofId,
  isEmbeddedWebViewUserAgent,
  readPendingGoogleRedirect,
  savePendingGoogleRedirect,
  shouldFallbackToRedirect,
} from './googleSignInFlow';

function createMemoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(key: string) {
      return map.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(map.keys())[index] ?? null;
    },
    removeItem(key: string) {
      map.delete(key);
    },
    setItem(key: string, value: string) {
      map.set(key, value);
    },
  };
}

test('isEmbeddedWebViewUserAgent detects in-app WebViews while allowing Chrome and Safari', () => {
  assert.equal(
    isEmbeddedWebViewUserAgent(
      'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1',
    ),
    false,
  );
  assert.equal(
    isEmbeddedWebViewUserAgent(
      'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
    ),
    false,
  );
  assert.equal(
    isEmbeddedWebViewUserAgent(
      'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Instagram 320.0.0.0',
    ),
    true,
  );
  assert.equal(
    isEmbeddedWebViewUserAgent(
      'Mozilla/5.0 (Linux; Android 14; Pixel 8; wv) AppleWebKit/537.36 Chrome/131.0.0.0 Mobile Safari/537.36',
    ),
    true,
  );
});

test('shouldFallbackToRedirect only triggers for popup-blocked or unsupported popup environments', () => {
  assert.equal(shouldFallbackToRedirect('auth/popup-blocked'), true);
  assert.equal(
    shouldFallbackToRedirect('auth/operation-not-supported-in-this-environment'),
    true,
  );
  assert.equal(shouldFallbackToRedirect('auth/popup-closed-by-user'), false);
  assert.equal(shouldFallbackToRedirect('auth/unauthorized-domain'), false);
});

test('pending redirect session storage expires after 10 minutes and clears cleanly', () => {
  const storage = createMemoryStorage();
  const t0 = 1_700_000_000_000;
  savePendingGoogleRedirect('akhilesh', storage, t0);

  const fresh = readPendingGoogleRedirect(storage, t0 + 60_000);
  assert.equal(fresh?.candidateId, 'akhilesh');

  const expired = readPendingGoogleRedirect(storage, t0 + 11 * 60_000);
  assert.equal(expired, null);

  savePendingGoogleRedirect('yogi', storage, t0);
  clearPendingGoogleRedirect(storage);
  assert.equal(readPendingGoogleRedirect(storage, t0 + 1_000), null);
});

test('formatGoogleAuthError produces clear messages for unauthorized-domain and popup-blocked', () => {
  const msgDomain = formatGoogleAuthError(
    { code: 'auth/unauthorized-domain' },
    'en',
    'vote.example.com',
  );
  assert.match(msgDomain, /vote\.example\.com/);
  assert.match(msgDomain, /Authorized Domains/);

  const msgPopupHi = formatGoogleAuthError(
    { code: 'auth/popup-blocked' },
    'hi',
  );
  assert.match(msgPopupHi, /पॉप-अप/);
});

test('extractGoogleIdentityFromClaims validates Firebase UID, verified email, and Google sub', () => {
  const voter = extractGoogleIdentityFromClaims({
    uid: 'FirebaseUidABC12345',
    email: 'voter@gmail.com',
    emailVerified: true,
    displayName: 'UP Voter',
    signInProvider: 'google.com',
    claimGoogleIds: ['109876543210987654321'],
  });
  assert.deepEqual(voter, {
    uid: 'FirebaseUidABC12345',
    googleSub: '109876543210987654321',
    email: 'voter@gmail.com',
    name: 'UP Voter',
  });

  assert.throws(() =>
    extractGoogleIdentityFromClaims({
      uid: 'FirebaseUidABC12345',
      email: 'voter@gmail.com',
      emailVerified: false,
      signInProvider: 'google.com',
      claimGoogleIds: ['109876543210987654321'],
    }),
  );

  assert.throws(() =>
    extractGoogleIdentityFromClaims({
      uid: 'FirebaseUidABC12345',
      email: 'voter@gmail.com',
      emailVerified: true,
      signInProvider: 'password',
      claimGoogleIds: ['109876543210987654321'],
    }),
  );
});

test('generateClientVoteProofId returns URL-safe 32-char IDs matching firestore.rules constraints', () => {
  const a = generateClientVoteProofId();
  const b = generateClientVoteProofId();
  assert.notEqual(a, b);
  assert.match(a, /^[a-zA-Z0-9_-]{16,64}$/);
  assert.match(b, /^[a-zA-Z0-9_-]{16,64}$/);
});

