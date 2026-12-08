import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import firebaseConfig from './firebase-applet-config.json' with { type: 'json' };
import {
  authorizeVoteProof,
  getOtpProviderStatus,
  OtpServiceError,
  releaseVoteLockOnFailure,
  requestOtpChallenge,
  verifyOtpChallenge,
} from './src/server/otpService.ts';
import { saveValidatedBase64Image } from './src/server/security.ts';
import type { VoterContactType } from './src/shared/pollLogic.ts';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);
const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');
const PUBLIC_DIR = path.resolve(process.cwd(), 'public');
const DIST_DIR = path.resolve(process.cwd(), 'dist');

fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const BOOTSTRAPPED_ADMIN_EMAIL = 'isonu9451@gmail.com';

const adminApp = getApps().length
  ? getApp()
  : initializeApp({ projectId: firebaseConfig.projectId });
const adminAuth = getAuth(adminApp);

interface AdminRequest extends Request {
  adminEmail?: string;
}

async function requireFirebaseAdmin(
  req: AdminRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Administrator authentication required.' });
    return;
  }

  const idToken = authHeader.slice('Bearer '.length).trim();
  if (!idToken) {
    res.status(401).json({ error: 'Missing Firebase ID token.' });
    return;
  }

  try {
    const decoded = await adminAuth.verifyIdToken(idToken);
    if (
      decoded.email_verified !== true ||
      decoded.email?.toLowerCase() !== BOOTSTRAPPED_ADMIN_EMAIL
    ) {
      res.status(403).json({ error: 'Administrator access denied.' });
      return;
    }
    req.adminEmail = decoded.email;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired Firebase ID token.' });
  }
}

function parseContactType(value: unknown): VoterContactType | null {
  if (value === 'mobile' || value === 'email') {
    return value;
  }
  return null;
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '4mb' }));

  app.use('/uploads', express.static(UPLOADS_DIR));
  app.use(express.static(PUBLIC_DIR));

  app.get('/api/otp/status', (_req, res) => {
    const status = getOtpProviderStatus(process.env);
    res.json({
      smsConfigured: status.smsConfigured,
      emailConfigured: status.emailConfigured,
      smsProvider: status.smsProvider,
      emailProvider: status.emailProvider,
    });
  });

  app.post('/api/otp/request', async (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const contactType = parseContactType(body.contactType);
    const contactInput = typeof body.contactInput === 'string' ? body.contactInput : '';
    const candidateId =
      typeof body.candidateId === 'string' || typeof body.candidateId === 'number'
        ? String(body.candidateId)
        : '';
    const candidateName = typeof body.candidateName === 'string' ? body.candidateName : '';
    const pollId = typeof body.pollId === 'string' ? body.pollId : 'up-2027';

    if (!contactType) {
      res.status(400).json({
        ok: false,
        code: 'INVALID_CONTACT_TYPE',
        error: 'Contact type must be mobile or email.',
      });
      return;
    }

    try {
      const result = await requestOtpChallenge({
        contactType,
        contactInput,
        candidateId,
        candidateName,
        pollId,
        clientIp: req.ip || 'unknown',
        originHost: req.get('x-forwarded-host') || req.get('host') || 'localhost',
      });
      res.json({
        ok: true,
        challengeId: result.challengeId,
        expiresInSeconds: result.expiresInSeconds,
        maskedContact: result.maskedContact,
        contactType: result.contactType,
      });
    } catch (err) {
      if (err instanceof OtpServiceError) {
        res.status(err.status).json({
          ok: false,
          code: err.code,
          error: err.message,
        });
        return;
      }
      console.error('OTP request error:', err);
      res.status(502).json({
        ok: false,
        code: 'OTP_DELIVERY_FAILED',
        error:
          err instanceof Error
            ? err.message
            : 'Unable to dispatch verification OTP through the configured provider.',
      });
    }
  });

  app.post('/api/otp/verify', (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const contactType = parseContactType(body.contactType);
    const challengeId = typeof body.challengeId === 'string' ? body.challengeId : '';
    const otpCode = typeof body.otpCode === 'string' ? body.otpCode : '';
    const contactInput = typeof body.contactInput === 'string' ? body.contactInput : '';
    const candidateId =
      typeof body.candidateId === 'string' || typeof body.candidateId === 'number'
        ? String(body.candidateId)
        : '';
    const pollId = typeof body.pollId === 'string' ? body.pollId : 'up-2027';

    if (!contactType) {
      res.status(400).json({
        ok: false,
        code: 'INVALID_CONTACT_TYPE',
        error: 'Contact type must be mobile or email.',
      });
      return;
    }

    try {
      const verified = verifyOtpChallenge({
        challengeId,
        otpCode,
        contactType,
        contactInput,
        candidateId,
        pollId,
      });
      res.json({
        ok: true,
        verificationToken: verified.verificationToken,
        proofId: verified.proofId,
        voterKey: verified.voterKey,
        contactType: verified.contactType,
        normalizedContact: verified.normalizedContact,
        candidateId: verified.candidateId,
        candidateName: verified.candidateName,
        pollId: verified.pollId,
      });
    } catch (err) {
      if (err instanceof OtpServiceError) {
        res.status(err.status).json({
          ok: false,
          code: err.code,
          error: err.message,
        });
        return;
      }
      res.status(500).json({
        ok: false,
        code: 'OTP_VERIFY_FAILED',
        error: 'Unable to verify OTP right now.',
      });
    }
  });

  app.post('/api/vote/authorize', (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const verificationToken =
      typeof body.verificationToken === 'string' ? body.verificationToken : '';
    const candidateId =
      typeof body.candidateId === 'string' || typeof body.candidateId === 'number'
        ? String(body.candidateId)
        : '';
    const pollId = typeof body.pollId === 'string' ? body.pollId : 'up-2027';

    try {
      const claims = authorizeVoteProof({
        verificationToken,
        candidateId,
        pollId,
      });
      res.json({
        ok: true,
        proofId: claims.proofId,
        voterKey: claims.voterKey,
        contactType: claims.contactType,
        normalizedContact: claims.normalizedContact,
        candidateId: claims.candidateId,
        candidateName: claims.candidateName,
        pollId: claims.pollId,
      });
    } catch (err) {
      if (err instanceof OtpServiceError) {
        res.status(err.status).json({
          ok: false,
          code: err.code,
          error: err.message,
        });
        return;
      }
      res.status(500).json({
        ok: false,
        code: 'AUTHORIZATION_FAILED',
        error: 'Unable to authorize vote submission.',
      });
    }
  });

  app.post('/api/vote/release', (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const pollId = typeof body.pollId === 'string' ? body.pollId : '';
    const voterKey = typeof body.voterKey === 'string' ? body.voterKey : '';
    const reason = body.reason === 'duplicate' ? 'duplicate' : 'transient';
    if (pollId && voterKey) {
      releaseVoteLockOnFailure(pollId, voterKey, reason);
    }
    res.json({ ok: true });
  });

  app.post('/api/admin/upload', requireFirebaseAdmin, (req, res) => {
    const body = req.body as { dataUrl?: string };
    if (!body.dataUrl || typeof body.dataUrl !== 'string') {
      res.status(400).json({ error: 'Missing image payload.' });
      return;
    }
    try {
      const url = saveValidatedBase64Image(body.dataUrl, UPLOADS_DIR);
      res.json({ ok: true, url });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Failed to process image.',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await import('vite');
    const viteServer = await vite.createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(viteServer.middlewares);
  } else {
    app.use(express.static(DIST_DIR));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(DIST_DIR, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`UP 2027 Public Poll server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
