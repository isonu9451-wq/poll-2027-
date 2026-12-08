import http from 'node:http';
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  authorizeVoteProof,
  getOtpProviderStatus,
  OtpServiceError,
  releaseVoteLockOnFailure,
  requestOtpChallenge,
  resetOtpStateForTests,
  verifyOtpChallenge,
} from './otpService';

test('getOtpProviderStatus reports unconfigured when no provider env vars exist', () => {
  const status = getOtpProviderStatus({});
  assert.equal(status.smsConfigured, false);
  assert.equal(status.emailConfigured, false);
  assert.equal(status.smsProvider, null);
  assert.equal(status.emailProvider, null);
});

test('requestOtpChallenge refuses to fake OTP when no provider is configured', async () => {
  resetOtpStateForTests();
  await assert.rejects(
    () =>
      requestOtpChallenge({
        contactType: 'mobile',
        contactInput: '9876543210',
        candidateId: '1',
        candidateName: 'Yogi Adityanath',
        pollId: 'up-2027',
        clientIp: '127.0.0.1',
        originHost: 'localhost:3000',
        env: {},
      }),
    (err: unknown) =>
      err instanceof OtpServiceError &&
      err.status === 503 &&
      err.code === 'OTP_PROVIDER_NOT_CONFIGURED',
  );
});

test('full OTP delivery, wrong code rejection, verification, proof consumption, and duplicate guard work end-to-end', async () => {
  resetOtpStateForTests();
  const capturedPayloads: Array<Record<string, unknown>> = [];

  const server = http.createServer((req, res) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
    });
    req.on('end', () => {
      capturedPayloads.push(JSON.parse(raw) as Record<string, unknown>);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true }));
    });
  });

  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  assert.ok(addr && typeof addr === 'object');
  const webhookUrl = `http://127.0.0.1:${addr.port}/otp`;

  try {
    const testEnv: NodeJS.ProcessEnv = {
      SMS_WEBHOOK_URL: webhookUrl,
      EMAIL_OTP_WEBHOOK_URL: webhookUrl,
    };

    const status = getOtpProviderStatus(testEnv);
    assert.equal(status.smsConfigured, true);
    assert.equal(status.emailConfigured, true);

    // 1. Mobile OTP request dispatches real 6-digit OTP & WebOTP format message
    const smsChallenge = await requestOtpChallenge({
      contactType: 'mobile',
      contactInput: '+91 98765-43210',
      candidateId: '2',
      candidateName: 'Akhilesh Yadav',
      pollId: 'up-2027',
      clientIp: '127.0.0.1',
      originHost: 'up2027.example.com',
      env: testEnv,
    });

    assert.equal(capturedPayloads.length, 1);
    const sentSmsOtp = String(capturedPayloads[0].otp);
    assert.match(sentSmsOtp, /^\d{6}$/);
    assert.match(String(capturedPayloads[0].message), new RegExp(`@up2027\\.example\\.com #${sentSmsOtp}$`));

    // 2. Wrong OTP fails safely without confirming
    assert.throws(
      () =>
        verifyOtpChallenge({
          challengeId: smsChallenge.challengeId,
          otpCode: sentSmsOtp === '000000' ? '111111' : '000000',
          contactType: 'mobile',
          contactInput: '9876543210',
          candidateId: '2',
          pollId: 'up-2027',
        }),
      (err: unknown) => err instanceof OtpServiceError && err.code === 'WRONG_OTP',
    );

    // 3. Correct OTP issues signed proof token
    const verified = verifyOtpChallenge({
      challengeId: smsChallenge.challengeId,
      otpCode: sentSmsOtp,
      contactType: 'mobile',
      contactInput: '9876543210',
      candidateId: '2',
      pollId: 'up-2027',
    });

    // 4. Consuming proof succeeds once
    const claims = authorizeVoteProof({
      verificationToken: verified.verificationToken,
      candidateId: '2',
      pollId: 'up-2027',
    });
    assert.equal(claims.voterKey, '9876543210');

    // 5. Replaying same proof is rejected
    assert.throws(
      () =>
        authorizeVoteProof({
          verificationToken: verified.verificationToken,
          candidateId: '2',
          pollId: 'up-2027',
        }),
      (err: unknown) => err instanceof OtpServiceError && err.code === 'PROOF_ALREADY_CONSUMED',
    );

    // 6. Requesting a new OTP with the same normalized mobile is blocked as duplicate
    await assert.rejects(
      () =>
        requestOtpChallenge({
          contactType: 'mobile',
          contactInput: '09876543210',
          candidateId: '1',
          candidateName: 'Yogi Adityanath',
          pollId: 'up-2027',
          clientIp: '127.0.0.1',
          originHost: 'up2027.example.com',
          env: testEnv,
        }),
      (err: unknown) => err instanceof OtpServiceError && err.code === 'DUPLICATE_VOTE',
    );

    // 7. Email OTP flow + transient failure lock release works cleanly
    const emailChallenge = await requestOtpChallenge({
      contactType: 'email',
      contactInput: 'Citizen@Example.com',
      candidateId: '4',
      candidateName: 'Chandrashekhar Azad',
      pollId: 'up-2027',
      clientIp: '127.0.0.1',
      originHost: 'up2027.example.com',
      env: testEnv,
    });
    assert.equal(capturedPayloads.length, 2);
    const sentEmailOtp = String(capturedPayloads[1].otp);
    const emailVerified = verifyOtpChallenge({
      challengeId: emailChallenge.challengeId,
      otpCode: sentEmailOtp,
      contactType: 'email',
      contactInput: 'citizen@example.com',
      candidateId: '4',
      pollId: 'up-2027',
    });
    const emailClaims = authorizeVoteProof({
      verificationToken: emailVerified.verificationToken,
      candidateId: '4',
      pollId: 'up-2027',
    });
    releaseVoteLockOnFailure('up-2027', emailClaims.voterKey, 'transient');

    // After transient rollback, email can request OTP again
    const retryChallenge = await requestOtpChallenge({
      contactType: 'email',
      contactInput: 'citizen@example.com',
      candidateId: '4',
      candidateName: 'Chandrashekhar Azad',
      pollId: 'up-2027',
      clientIp: '127.0.0.1',
      originHost: 'up2027.example.com',
      env: testEnv,
    });
    assert.ok(retryChallenge.challengeId);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});
