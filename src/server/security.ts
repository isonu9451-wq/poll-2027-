import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { getHmacPepper } from './db.ts';

const EPHEMERAL_SIGNING_KEY =
  process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

function getActiveSecret(): string {
  return process.env.SESSION_SECRET || getHmacPepper() || EPHEMERAL_SIGNING_KEY;
}

export function hashSensitiveValue(value: string): string {
  return crypto
    .createHmac('sha256', getActiveSecret())
    .update(value)
    .digest('hex');
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) {
    return false;
  }
  const [salt, originalHex] = parts;
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  const originalBuf = Buffer.from(originalHex, 'hex');
  if (derivedBuf.length !== originalBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(derivedBuf, originalBuf);
}

export function signToken(payload: Record<string, unknown>, ttlMs: number): string {
  const body = {
    ...payload,
    exp: Date.now() + ttlMs,
  };
  const encoded = Buffer.from(JSON.stringify(body), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getActiveSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifySignedToken<T extends Record<string, unknown>>(
  token: string,
): (T & { exp: number }) | null {
  const parts = token.split('.');
  if (parts.length !== 2) {
    return null;
  }
  const [encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', getActiveSecret())
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) {
    return null;
  }
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8'),
    ) as T & { exp: number };
    if (typeof parsed.exp !== 'number' || Date.now() > parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function createHumanChallenge(): {
  question: string;
  challengeToken: string;
} {
  const a = crypto.randomInt(2, 12);
  const b = crypto.randomInt(2, 12);
  const answer = a + b;
  const challengeToken = signToken(
    {
      kind: 'human_challenge',
      answer,
      issuedAt: Date.now(),
      nonce: crypto.randomBytes(8).toString('hex'),
    },
    10 * 60 * 1000,
  );
  return {
    question: `What is ${a} + ${b}?`,
    challengeToken,
  };
}

export function verifyHumanChallenge(
  challengeToken: string,
  userAnswer: string,
): { ok: boolean; reason?: string } {
  const parsed = verifySignedToken<{
    kind: string;
    answer: number;
    issuedAt: number;
  }>(challengeToken);
  if (!parsed || parsed.kind !== 'human_challenge') {
    return { ok: false, reason: 'Verification challenge expired. Please refresh and try again.' };
  }
  // Basic bot speed check: humans take at least 800ms to read & submit
  if (Date.now() - parsed.issuedAt < 800) {
    return { ok: false, reason: 'Submission was too fast. Please verify you are human and try again.' };
  }
  const numericAnswer = Number(userAnswer.trim());
  if (!Number.isFinite(numericAnswer) || numericAnswer !== parsed.answer) {
    return { ok: false, reason: 'Incorrect verification answer. Please try again.' };
  }
  return { ok: true };
}

export function saveValidatedBase64Image(
  dataUrl: string,
  uploadsDir: string,
): string {
  const match = /^data:(image\/(?:png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(
    dataUrl.trim(),
  );
  if (!match) {
    throw new Error('Only PNG, JPEG, or WebP images are permitted.');
  }

  const mime = match[1];
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length === 0 || buffer.length > 2 * 1024 * 1024) {
    throw new Error('Image size must be under 2 MB.');
  }

  let ext = '';
  if (
    mime === 'image/png' &&
    buffer.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]))
  ) {
    ext = 'png';
  } else if (
    (mime === 'image/jpeg' || mime === 'image/jpg') &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    ext = 'jpg';
  } else if (
    mime === 'image/webp' &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    ext = 'webp';
  } else {
    throw new Error('Uploaded file content does not match a valid image signature.');
  }

  fs.mkdirSync(uploadsDir, { recursive: true });
  const filename = `candidate-${crypto.randomUUID()}.${ext}`;
  const resolvedBase = path.resolve(uploadsDir);
  const resolvedTarget = path.resolve(resolvedBase, filename);
  if (!resolvedTarget.startsWith(resolvedBase + path.sep)) {
    throw new Error('Invalid upload target path.');
  }
  fs.writeFileSync(resolvedTarget, buffer);
  return `/uploads/${filename}`;
}

const rateBuckets = new Map<string, number[]>();

export function checkSlidingRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number,
): boolean {
  const now = Date.now();
  const cutoff = now - windowMs;
  const timestamps = (rateBuckets.get(key) ?? []).filter((ts) => ts > cutoff);
  if (timestamps.length >= maxRequests) {
    rateBuckets.set(key, timestamps);
    return false;
  }
  timestamps.push(now);
  rateBuckets.set(key, timestamps);
  return true;
}
