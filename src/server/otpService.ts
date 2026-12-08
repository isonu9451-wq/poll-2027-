import crypto from 'node:crypto';
import {
  buildVoteSubmissionPayload,
  maskContactForDisplay,
  normalizeEmailAddress,
  normalizeIndianMobile,
  type VoterContactType,
} from '../shared/pollLogic.ts';
import {
  checkSlidingRateLimit,
  hashSensitiveValue,
  signToken,
  verifySignedToken,
} from './security.ts';

export type SmsProviderName = 'twilio' | 'msg91' | 'fast2sms' | 'webhook' | null;
export type EmailProviderName = 'resend' | 'sendgrid' | 'webhook' | null;

export interface OtpProviderStatus {
  smsConfigured: boolean;
  emailConfigured: boolean;
  smsProvider: SmsProviderName;
  emailProvider: EmailProviderName;
}

interface PendingOtpChallenge {
  challengeId: string;
  contactType: VoterContactType;
  normalizedContact: string;
  voterKey: string;
  candidateId: string;
  candidateName: string;
  pollId: string;
  otpHash: string;
  expiresAt: number;
  attempts: number;
  used: boolean;
}

interface VerifiedVoteProofClaims extends Record<string, unknown> {
  kind: 'verified_vote_proof';
  proofId: string;
  challengeId: string;
  voterKey: string;
  contactType: VoterContactType;
  normalizedContact: string;
  candidateId: string;
  candidateName: string;
  pollId: string;
}

const OTP_TTL_MS = 5 * 60 * 1000;
const PROOF_TTL_MS = 10 * 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;

const pendingChallenges = new Map<string, PendingOtpChallenge>();
const consumedProofIds = new Set<string>();
const submittedPollVoters = new Set<string>();

function cleanupExpiredChallenges(): void {
  const now = Date.now();
  for (const [id, ch] of pendingChallenges.entries()) {
    if (now > ch.expiresAt || ch.used) {
      if (now > ch.expiresAt) {
        pendingChallenges.delete(id);
      }
    }
  }
}

export function getOtpProviderStatus(
  env: NodeJS.ProcessEnv = process.env,
): OtpProviderStatus {
  let smsProvider: SmsProviderName = null;
  if (
    env.TWILIO_ACCOUNT_SID?.trim() &&
    env.TWILIO_AUTH_TOKEN?.trim() &&
    env.TWILIO_FROM_NUMBER?.trim()
  ) {
    smsProvider = 'twilio';
  } else if (env.MSG91_AUTH_KEY?.trim() && env.MSG91_TEMPLATE_ID?.trim()) {
    smsProvider = 'msg91';
  } else if (env.FAST2SMS_API_KEY?.trim()) {
    smsProvider = 'fast2sms';
  } else if (env.SMS_WEBHOOK_URL?.trim()) {
    smsProvider = 'webhook';
  }

  let emailProvider: EmailProviderName = null;
  if (env.RESEND_API_KEY?.trim() && env.OTP_EMAIL_FROM?.trim()) {
    emailProvider = 'resend';
  } else if (env.SENDGRID_API_KEY?.trim() && env.OTP_EMAIL_FROM?.trim()) {
    emailProvider = 'sendgrid';
  } else if (env.EMAIL_OTP_WEBHOOK_URL?.trim()) {
    emailProvider = 'webhook';
  }

  return {
    smsConfigured: smsProvider !== null,
    emailConfigured: emailProvider !== null,
    smsProvider,
    emailProvider,
  };
}

function formatWebOtpSmsMessage(
  otp: string,
  candidateName: string,
  originHost: string,
): string {
  const cleanHost = originHost.replace(/^https?:\/\//, '').split('/')[0] || 'localhost';
  return `Your verification OTP to vote for ${candidateName} in the UP 2027 Public Opinion Poll is ${otp}. Valid for 5 minutes.\n\n@${cleanHost} #${otp}`;
}

async function dispatchSmsOtp(params: {
  provider: Exclude<SmsProviderName, null>;
  mobile10: string;
  otp: string;
  candidateName: string;
  pollId: string;
  originHost: string;
  env: NodeJS.ProcessEnv;
}): Promise<void> {
  const { provider, mobile10, otp, candidateName, pollId, originHost, env } = params;
  const e164Mobile = `+91${mobile10}`;
  const message = formatWebOtpSmsMessage(otp, candidateName, originHost);

  if (provider === 'twilio') {
    const sid = env.TWILIO_ACCOUNT_SID!.trim();
    const token = env.TWILIO_AUTH_TOKEN!.trim();
    const from = env.TWILIO_FROM_NUMBER!.trim();
    const auth = Buffer.from(`${sid}:${token}`).toString('base64');
    const body = new URLSearchParams({
      To: e164Mobile,
      From: from,
      Body: message,
    });
    const res = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`,
      {
        method: 'POST',
        headers: {
          Authorization: `Basic ${auth}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body,
      },
    );
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Twilio SMS delivery failed (${res.status}): ${errText.slice(0, 140)}`);
    }
    return;
  }

  if (provider === 'msg91') {
    const res = await fetch('https://control.msg91.com/api/v5/otp', {
      method: 'POST',
      headers: {
        authkey: env.MSG91_AUTH_KEY!.trim(),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        template_id: env.MSG91_TEMPLATE_ID!.trim(),
        mobile: `91${mobile10}`,
        otp,
      }),
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`MSG91 SMS delivery failed (${res.status}): ${errText.slice(0, 140)}`);
    }
    return;
  }

  if (provider === 'fast2sms') {
    const res = await fetch('https://www.fast2sms.com/dev/bulkV2', {
      method: 'POST',
      headers: {
        authorization: env.FAST2SMS_API_KEY!.trim(),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        route: 'otp',
        variables_values: otp,
        numbers: mobile10,
      }),
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Fast2SMS delivery failed (${res.status}): ${errText.slice(0, 140)}`);
    }
    return;
  }

  // Generic SMS Webhook
  const webhookUrl = env.SMS_WEBHOOK_URL!.trim();
  const parsedUrl = new URL(webhookUrl);
  if (parsedUrl.protocol !== 'https:' && parsedUrl.protocol !== 'http:') {
    throw new Error('Configured SMS_WEBHOOK_URL must use http or https.');
  }
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (env.SMS_API_KEY?.trim()) {
    headers.Authorization = `Bearer ${env.SMS_API_KEY.trim()}`;
  }
  const res = await fetch(parsedUrl.toString(), {
    method: 'POST',
    headers,
    body: JSON.stringify({
      channel: 'sms',
      to: e164Mobile,
      mobile: mobile10,
      otp,
      message,
      pollId,
    }),
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`SMS webhook delivery failed (${res.status}): ${errText.slice(0, 140)}`);
  }
}

async function dispatchEmailOtp(params: {
  provider: Exclude<EmailProviderName, null>;
  email: string;
  otp: string;
  candidateName: string;
  pollId: string;
  env: NodeJS.ProcessEnv;
}): Promise<void> {
  const { provider, email, otp, candidateName, pollId, env } = params;
  const subject = `Your UP 2027 Opinion Poll Verification OTP: ${otp}`;
  const text = `Your one-time verification code to submit a vote for ${candidateName} in the Uttar Pradesh 2027 public opinion poll is ${otp}.\n\nThis code expires in 5 minutes. If you did not request this code, you may ignore this message.`;

  if (provider === 'resend') {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY!.trim()}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: env.OTP_EMAIL_FROM!.trim(),
        to: [email],
        subject,
        text,
      }),
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Resend email delivery failed (${res.status}): ${errText.slice(0, 140)}`);
    }
    return;
  }

  if (provider === 'sendgrid') {
    const res = await fetch('https://api.sendgrid.com/v3/mail/send', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.SENDGRID_API_KEY!.trim()}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        personalizations: [{ to: [{ email }] }],
        from: { email: env.OTP_EMAIL_FROM!.trim() },
        subject,
        content: [{ type: 'text/plain', value: text }],
      }),
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`SendGrid email delivery failed (${res.status}): ${errText.slice(0, 140)}`);
    }
    return;
  }

  const webhookUrl = env.EMAIL_OTP_WEBHOOK_URL!.trim();
  const parsedUrl = new URL(webhookUrl);
  if (parsedUrl.protocol !== 'https:' && parsedUrl.protocol !== 'http:') {
    throw new Error('Configured EMAIL_OTP_WEBHOOK_URL must use http or https.');
  }
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (env.EMAIL_OTP_API_KEY?.trim()) {
    headers.Authorization = `Bearer ${env.EMAIL_OTP_API_KEY.trim()}`;
  }
  const res = await fetch(parsedUrl.toString(), {
    method: 'POST',
    headers,
    body: JSON.stringify({
      channel: 'email',
      to: email,
      otp,
      subject,
      text,
      pollId,
    }),
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Email webhook delivery failed (${res.status}): ${errText.slice(0, 140)}`);
  }
}

export class OtpServiceError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export async function requestOtpChallenge(params: {
  contactType: VoterContactType;
  contactInput: string;
  candidateId: string;
  candidateName: string;
  pollId: string;
  clientIp: string;
  originHost: string;
  env?: NodeJS.ProcessEnv;
}): Promise<{
  challengeId: string;
  expiresInSeconds: number;
  maskedContact: string;
  contactType: VoterContactType;
  normalizedContact: string;
}> {
  cleanupExpiredChallenges();
  const env = params.env ?? process.env;
  const payload = buildVoteSubmissionPayload({
    contactType: params.contactType,
    contactInput: params.contactInput,
    candidateId: params.candidateId,
    candidateName: params.candidateName,
    pollId: params.pollId,
  });

  if (!payload) {
    throw new OtpServiceError(
      400,
      'INVALID_CONTACT',
      params.contactType === 'mobile'
        ? 'Enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.'
        : 'Enter a valid email address.',
    );
  }

  const providerStatus = getOtpProviderStatus(env);
  if (payload.contactType === 'mobile' && !providerStatus.smsProvider) {
    throw new OtpServiceError(
      503,
      'OTP_PROVIDER_NOT_CONFIGURED',
      'SMS OTP delivery provider is not configured on the server yet. Configure Twilio, MSG91, Fast2SMS, or SMS_WEBHOOK_URL, or use Email OTP if configured.',
    );
  }
  if (payload.contactType === 'email' && !providerStatus.emailProvider) {
    throw new OtpServiceError(
      503,
      'OTP_PROVIDER_NOT_CONFIGURED',
      'Email OTP delivery provider is not configured on the server yet. Configure Resend, SendGrid, or EMAIL_OTP_WEBHOOK_URL, or use Mobile OTP if configured.',
    );
  }

  const pollVoterComposite = `${payload.pollId}:${payload.voterKey}`;
  if (submittedPollVoters.has(pollVoterComposite)) {
    throw new OtpServiceError(
      409,
      'DUPLICATE_VOTE',
      'A vote has already been submitted using this mobile number or email address in this poll.',
    );
  }

  const rateAllowed =
    checkSlidingRateLimit(`otp:ip:${params.clientIp}`, 15, 10 * 60 * 1000) &&
    checkSlidingRateLimit(`otp:voter:${pollVoterComposite}`, 4, 10 * 60 * 1000);

  if (!rateAllowed) {
    throw new OtpServiceError(
      429,
      'RATE_LIMITED',
      'Too many OTP requests. Please wait a few minutes before requesting another code.',
    );
  }

  const otpCode = crypto.randomInt(100000, 1000000).toString();
  const challengeId = `otp_${crypto.randomUUID().replace(/-/g, '')}`;
  const otpHash = hashSensitiveValue(`${challengeId}:${payload.voterKey}:${otpCode}`);

  if (payload.contactType === 'mobile') {
    await dispatchSmsOtp({
      provider: providerStatus.smsProvider!,
      mobile10: payload.contactValue,
      otp: otpCode,
      candidateName: payload.candidateName,
      pollId: payload.pollId,
      originHost: params.originHost,
      env,
    });
  } else {
    await dispatchEmailOtp({
      provider: providerStatus.emailProvider!,
      email: payload.contactValue,
      otp: otpCode,
      candidateName: payload.candidateName,
      pollId: payload.pollId,
      env,
    });
  }

  pendingChallenges.set(challengeId, {
    challengeId,
    contactType: payload.contactType,
    normalizedContact: payload.contactValue,
    voterKey: payload.voterKey,
    candidateId: payload.candidateId,
    candidateName: payload.candidateName,
    pollId: payload.pollId,
    otpHash,
    expiresAt: Date.now() + OTP_TTL_MS,
    attempts: 0,
    used: false,
  });

  return {
    challengeId,
    expiresInSeconds: Math.floor(OTP_TTL_MS / 1000),
    maskedContact: maskContactForDisplay(payload.contactType, payload.contactValue),
    contactType: payload.contactType,
    normalizedContact: payload.contactValue,
  };
}

export function verifyOtpChallenge(params: {
  challengeId: string;
  otpCode: string;
  contactType: VoterContactType;
  contactInput: string;
  candidateId: string;
  pollId: string;
}): {
  verificationToken: string;
  proofId: string;
  challengeId: string;
  voterKey: string;
  contactType: VoterContactType;
  normalizedContact: string;
  candidateId: string;
  candidateName: string;
  pollId: string;
} {
  cleanupExpiredChallenges();
  const challenge = pendingChallenges.get(params.challengeId.trim());
  if (!challenge) {
    throw new OtpServiceError(
      400,
      'CHALLENGE_NOT_FOUND',
      'Verification session expired or could not be found. Please request a new OTP.',
    );
  }
  if (challenge.used) {
    throw new OtpServiceError(
      400,
      'CHALLENGE_USED',
      'This OTP has already been used. Please request a new OTP if needed.',
    );
  }
  if (Date.now() > challenge.expiresAt) {
    pendingChallenges.delete(challenge.challengeId);
    throw new OtpServiceError(
      400,
      'OTP_EXPIRED',
      'Your verification code has expired. Please request a new OTP.',
    );
  }

  const normalizedContact =
    params.contactType === 'mobile'
      ? normalizeIndianMobile(params.contactInput)
      : normalizeEmailAddress(params.contactInput);

  if (
    !normalizedContact ||
    challenge.contactType !== params.contactType ||
    challenge.normalizedContact !== normalizedContact ||
    challenge.candidateId !== String(params.candidateId).trim() ||
    challenge.pollId !== String(params.pollId).trim()
  ) {
    throw new OtpServiceError(
      400,
      'CHALLENGE_MISMATCH',
      'Verification details do not match this request. Please start again.',
    );
  }

  const cleanOtp = params.otpCode.replace(/\D/g, '');
  if (cleanOtp.length !== 6) {
    throw new OtpServiceError(400, 'INVALID_OTP_FORMAT', 'Enter the 6-digit verification OTP.');
  }

  challenge.attempts += 1;
  const expectedHash = hashSensitiveValue(
    `${challenge.challengeId}:${challenge.voterKey}:${cleanOtp}`,
  );
  const actualBuf = Buffer.from(challenge.otpHash, 'utf8');
  const providedBuf = Buffer.from(expectedHash, 'utf8');

  if (
    actualBuf.length !== providedBuf.length ||
    !crypto.timingSafeEqual(actualBuf, providedBuf)
  ) {
    if (challenge.attempts >= MAX_OTP_ATTEMPTS) {
      pendingChallenges.delete(challenge.challengeId);
      throw new OtpServiceError(
        429,
        'MAX_OTP_ATTEMPTS',
        'Too many incorrect OTP attempts. Please request a new verification code.',
      );
    }
    throw new OtpServiceError(
      400,
      'WRONG_OTP',
      `Incorrect verification OTP. ${MAX_OTP_ATTEMPTS - challenge.attempts} attempt(s) remaining.`,
    );
  }

  challenge.used = true;
  const proofId = `vp_${crypto.randomUUID().replace(/-/g, '')}`;
  const verificationToken = signToken(
    {
      kind: 'verified_vote_proof',
      proofId,
      challengeId: challenge.challengeId,
      voterKey: challenge.voterKey,
      contactType: challenge.contactType,
      normalizedContact: challenge.normalizedContact,
      candidateId: challenge.candidateId,
      candidateName: challenge.candidateName,
      pollId: challenge.pollId,
    } satisfies VerifiedVoteProofClaims,
    PROOF_TTL_MS,
  );

  return {
    verificationToken,
    proofId,
    challengeId: challenge.challengeId,
    voterKey: challenge.voterKey,
    contactType: challenge.contactType,
    normalizedContact: challenge.normalizedContact,
    candidateId: challenge.candidateId,
    candidateName: challenge.candidateName,
    pollId: challenge.pollId,
  };
}

export function authorizeVoteProof(params: {
  verificationToken: string;
  candidateId: string;
  pollId: string;
}): VerifiedVoteProofClaims {
  const claims = verifySignedToken<VerifiedVoteProofClaims>(params.verificationToken);
  if (!claims || claims.kind !== 'verified_vote_proof') {
    throw new OtpServiceError(
      401,
      'INVALID_PROOF',
      'OTP verification token is invalid or expired. Please verify your OTP again.',
    );
  }
  if (
    claims.candidateId !== String(params.candidateId).trim() ||
    claims.pollId !== String(params.pollId).trim()
  ) {
    throw new OtpServiceError(
      400,
      'PROOF_MISMATCH',
      'Verification proof does not match the selected candidate or poll.',
    );
  }
  if (consumedProofIds.has(claims.proofId)) {
    throw new OtpServiceError(
      409,
      'PROOF_ALREADY_CONSUMED',
      'This OTP verification has already been used for a vote submission.',
    );
  }

  const pollVoterComposite = `${claims.pollId}:${claims.voterKey}`;
  if (submittedPollVoters.has(pollVoterComposite)) {
    throw new OtpServiceError(
      409,
      'DUPLICATE_VOTE',
      'A vote has already been submitted using this mobile number or email address in this poll.',
    );
  }

  consumedProofIds.add(claims.proofId);
  submittedPollVoters.add(pollVoterComposite);
  return claims;
}

export function releaseVoteLockOnFailure(
  pollId: string,
  voterKey: string,
  reason: 'duplicate' | 'transient',
): void {
  if (reason === 'transient') {
    submittedPollVoters.delete(`${pollId}:${voterKey}`);
  }
}

export function resetOtpStateForTests(): void {
  pendingChallenges.clear();
  consumedProofIds.clear();
  submittedPollVoters.clear();
}
