import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import {
  isValidImageUrlOrPath,
  normalizeIndianMobile,
} from './src/shared/pollLogic.ts';
import {
  db,
  getPollSettings,
  getPollSnapshot,
  initDatabase,
  logSecurityEvent,
  upsertCandidate,
} from './src/server/db.ts';
import {
  checkSlidingRateLimit,
  createHumanChallenge,
  hashPassword,
  hashSensitiveValue,
  saveValidatedBase64Image,
  signToken,
  verifyHumanChallenge,
  verifyPassword,
  verifySignedToken,
} from './src/server/security.ts';

dotenv.config();
initDatabase();

const PORT = Number(process.env.PORT || 3000);
const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');
const PUBLIC_DIR = path.resolve(process.cwd(), 'public');
const DIST_DIR = path.resolve(process.cwd(), 'dist');

fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const sseClients = new Set<Response>();

function broadcastPollUpdate(): void {
  const snapshot = getPollSnapshot(false);
  const payload = `event: poll\ndata: ${JSON.stringify(snapshot)}\n\n`;
  for (const res of sseClients) {
    try {
      res.write(payload);
    } catch {
      sseClients.delete(res);
    }
  }
}

function getClientIp(req: Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim();
  }
  return req.socket.remoteAddress || 'unknown';
}

interface AdminRequest extends Request {
  adminEmail?: string;
}

function requireAdmin(
  req: AdminRequest,
  res: Response,
  next: NextFunction,
): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Admin authentication required.' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  const payload = verifySignedToken<{ role: string; email: string }>(token);
  if (!payload || payload.role !== 'admin') {
    res.status(401).json({ error: 'Invalid or expired admin session.' });
    return;
  }
  req.adminEmail = payload.email;
  next();
}

function isEnvPasscodeConfigured(): boolean {
  return Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0);
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '4mb' }));

  app.use('/uploads', express.static(UPLOADS_DIR));
  app.use(express.static(PUBLIC_DIR));

  // Public Poll Snapshot
  app.get('/api/poll', (_req, res) => {
    res.json(getPollSnapshot(false));
  });

  // Real-time Server-Sent Events stream for live voting updates
  app.get('/api/poll/stream', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const snapshot = getPollSnapshot(false);
    res.write(`event: poll\ndata: ${JSON.stringify(snapshot)}\n\n`);
    sseClients.add(res);

    const heartbeat = setInterval(() => {
      try {
        res.write(': keepalive\n\n');
      } catch {
        clearInterval(heartbeat);
        sseClients.delete(res);
      }
    }, 25000);

    req.on('close', () => {
      clearInterval(heartbeat);
      sseClients.delete(res);
    });
  });

  // Bot-protection math challenge
  app.get('/api/vote/challenge', (_req, res) => {
    res.json(createHumanChallenge());
  });

  // Step 1: Request OTP for mobile verification
  app.post('/api/vote/request-otp', async (req, res) => {
    const clientIp = getClientIp(req);
    const ipHash = hashSensitiveValue(`ip:${clientIp}`);

    const settings = getPollSettings();
    if (!settings.isOpen) {
      res.status(403).json({
        error: 'Voting is currently closed by the poll administrator.',
      });
      return;
    }

    const body = req.body as {
      mobile?: string;
      challengeToken?: string;
      challengeAnswer?: string;
      website?: string;
    };

    // Honeypot check
    if (typeof body.website === 'string' && body.website.trim().length > 0) {
      logSecurityEvent(
        'honeypot_triggered',
        ipHash,
        'Automated submission filled hidden honeypot field.',
      );
      res.status(400).json({ error: 'Verification failed.' });
      return;
    }

    // Per-IP OTP request rate limit (max 15 requests per 15 min)
    if (!checkSlidingRateLimit(`otp_ip:${ipHash}`, 15, 15 * 60 * 1000)) {
      logSecurityEvent(
        'rate_limit_hit',
        ipHash,
        'Exceeded OTP request rate limit from IP.',
      );
      res.status(429).json({
        error: 'Too many verification requests from your network. Please wait a few minutes.',
      });
      return;
    }

    // Human verification check
    const humanCheck = verifyHumanChallenge(
      String(body.challengeToken || ''),
      String(body.challengeAnswer || ''),
    );
    if (!humanCheck.ok) {
      logSecurityEvent(
        'bot_challenge_failed',
        ipHash,
        humanCheck.reason || 'Human verification answer failed.',
      );
      res.status(400).json({ error: humanCheck.reason });
      return;
    }

    const normalizedMobile = normalizeIndianMobile(String(body.mobile || ''));
    if (!normalizedMobile) {
      res.status(400).json({
        error: 'Enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.',
      });
      return;
    }

    const phoneHash = hashSensitiveValue(`phone:${normalizedMobile}`);

    // Duplicate vote check BEFORE issuing OTP
    const existingVote = db
      .prepare('SELECT id, created_at FROM votes WHERE voter_phone_hash = ?')
      .get(phoneHash) as { id: number; created_at: string } | undefined;

    if (existingVote) {
      logSecurityEvent(
        'duplicate_vote_attempt',
        ipHash,
        'Duplicate vote blocked for an already-verified mobile number.',
      );
      res.status(409).json({
        error: 'A verified vote has already been recorded for this mobile number.',
      });
      return;
    }

    // Check hourly IP vote threshold from poll_settings
    const oneHourAgoIso = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const recentIpVotes = db
      .prepare(
        'SELECT COUNT(*) as count FROM votes WHERE ip_hash = ? AND created_at > ?',
      )
      .get(ipHash, oneHourAgoIso) as { count: number };

    if (recentIpVotes.count >= settings.maxVotesPerIpHour) {
      logSecurityEvent(
        'rate_limit_hit',
        ipHash,
        `Hourly IP vote cap (${settings.maxVotesPerIpHour}) reached.`,
      );
      res.status(429).json({
        error: 'Too many votes recorded from this network recently. Please try again later.',
      });
      return;
    }

    // Per-phone OTP cooldown (20 seconds)
    const nowMs = Date.now();
    const recentOtp = db
      .prepare(
        'SELECT created_at FROM otp_verifications WHERE phone_hash = ? ORDER BY id DESC LIMIT 1',
      )
      .get(phoneHash) as { created_at: number } | undefined;

    if (recentOtp && nowMs - recentOtp.created_at < 20_000) {
      res.status(429).json({
        error: 'Please wait 20 seconds before requesting another verification code.',
      });
      return;
    }

    const otpCode = String(crypto.randomInt(100000, 999999));
    const otpHash = hashSensitiveValue(`otp:${phoneHash}:${otpCode}`);
    const otpSessionToken = crypto.randomBytes(24).toString('hex');
    const expiresAt = nowMs + 5 * 60 * 1000;

    db.prepare(
      `INSERT INTO otp_verifications (
        phone_hash, otp_hash, challenge_token, attempts, max_attempts, used, ip_hash, expires_at, created_at
      ) VALUES (?, ?, ?, 0, 5, 0, ?, ?, ?)`,
    ).run(phoneHash, otpHash, otpSessionToken, ipHash, expiresAt, nowMs);

    const smsUrl = process.env.SMS_WEBHOOK_URL?.trim();
    const smsKey = process.env.SMS_API_KEY?.trim();

    if (smsUrl && smsKey) {
      try {
        const smsRes = await fetch(smsUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${smsKey}`,
          },
          body: JSON.stringify({
            to: `+91${normalizedMobile}`,
            message: `Your Uttar Pradesh 2027 Public Poll verification code is ${otpCode}. Valid for 5 minutes.`,
          }),
        });
        if (!smsRes.ok) {
          throw new Error(`SMS provider returned HTTP ${smsRes.status}`);
        }
        res.json({
          ok: true,
          otpSessionToken,
          mode: 'sms',
          expiresInSeconds: 300,
          maskedMobile: `+91 ******${normalizedMobile.slice(-4)}`,
        });
        return;
      } catch {
        res.status(502).json({
          error: 'Unable to reach SMS verification provider. Please try again shortly.',
        });
        return;
      }
    }

    // Transparent Preview Verification Mode when no SMS gateway credentials are configured
    res.json({
      ok: true,
      otpSessionToken,
      mode: 'preview',
      previewOtp: otpCode,
      expiresInSeconds: 300,
      maskedMobile: `+91 ******${normalizedMobile.slice(-4)}`,
      notice:
        'SMS gateway credentials (SMS_WEBHOOK_URL, SMS_API_KEY) are not configured. Preview verification code issued for testing.',
    });
  });

  // Step 2: Confirm OTP and cast verified vote atomically
  app.post('/api/vote/confirm', (req, res) => {
    const clientIp = getClientIp(req);
    const ipHash = hashSensitiveValue(`ip:${clientIp}`);
    const uaHash = hashSensitiveValue(
      `ua:${String(req.headers['user-agent'] || 'unknown')}`,
    );

    const settings = getPollSettings();
    if (!settings.isOpen) {
      res.status(403).json({ error: 'Voting is currently closed.' });
      return;
    }

    const body = req.body as {
      otpSessionToken?: string;
      otp?: string;
      candidateId?: number;
    };

    const token = String(body.otpSessionToken || '').trim();
    const otpInput = String(body.otp || '').trim();
    const candidateId = Number(body.candidateId);

    if (!token || !/^\d{6}$/.test(otpInput) || !Number.isInteger(candidateId) || candidateId <= 0) {
      res.status(400).json({
        error: 'Provide a valid 6-digit verification code and candidate selection.',
      });
      return;
    }

    const otpRecord = db
      .prepare('SELECT * FROM otp_verifications WHERE challenge_token = ?')
      .get(token) as
      | {
          id: number;
          phone_hash: string;
          otp_hash: string;
          attempts: number;
          max_attempts: number;
          used: number;
          expires_at: number;
        }
      | undefined;

    if (!otpRecord) {
      res.status(400).json({ error: 'Verification session not found. Please request a new code.' });
      return;
    }

    if (otpRecord.used === 1) {
      res.status(409).json({ error: 'This verification code has already been used.' });
      return;
    }

    if (Date.now() > otpRecord.expires_at) {
      res.status(410).json({ error: 'Verification code expired. Please request a new code.' });
      return;
    }

    if (otpRecord.attempts >= otpRecord.max_attempts) {
      logSecurityEvent(
        'invalid_otp_attempt',
        ipHash,
        'Maximum OTP verification attempts exceeded.',
      );
      res.status(429).json({
        error: 'Too many incorrect code attempts. Please request a new verification code.',
      });
      return;
    }

    const expectedOtpHash = hashSensitiveValue(
      `otp:${otpRecord.phone_hash}:${otpInput}`,
    );
    const matches = crypto.timingSafeEqual(
      Buffer.from(expectedOtpHash, 'hex'),
      Buffer.from(otpRecord.otp_hash, 'hex'),
    );

    if (!matches) {
      db.prepare(
        'UPDATE otp_verifications SET attempts = attempts + 1 WHERE id = ?',
      ).run(otpRecord.id);
      logSecurityEvent(
        'invalid_otp_attempt',
        ipHash,
        'Incorrect 6-digit OTP submitted.',
      );
      res.status(400).json({
        error: 'Incorrect verification code. Please check the 6-digit code and try again.',
      });
      return;
    }

    const candidate = db
      .prepare('SELECT id, name, is_active FROM candidates WHERE id = ?')
      .get(candidateId) as { id: number; name: string; is_active: number } | undefined;

    if (!candidate || candidate.is_active !== 1) {
      res.status(404).json({ error: 'Selected candidate is not currently active in this poll.' });
      return;
    }

    const receiptCode = `UP27-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    const nowIso = new Date().toISOString();

    try {
      db.exec('BEGIN IMMEDIATE');
      const consumeResult = db
        .prepare(
          'UPDATE otp_verifications SET used = 1 WHERE id = ? AND used = 0',
        )
        .run(otpRecord.id);

      if (consumeResult.changes === 0) {
        db.exec('ROLLBACK');
        res.status(409).json({ error: 'Verification session already consumed.' });
        return;
      }

      db.prepare(
        `INSERT INTO votes (
          candidate_id, voter_phone_hash, ip_hash, user_agent_hash, verification_method, receipt_code, created_at
        ) VALUES (?, ?, ?, ?, 'otp', ?, ?)`,
      ).run(
        candidate.id,
        otpRecord.phone_hash,
        ipHash,
        uaHash,
        receiptCode,
        nowIso,
      );
      db.exec('COMMIT');
    } catch (err) {
      try {
        db.exec('ROLLBACK');
      } catch {
        // ignore rollback error
      }
      const message = err instanceof Error ? err.message : '';
      if (message.includes('UNIQUE')) {
        logSecurityEvent(
          'duplicate_vote_attempt',
          ipHash,
          'Concurrent duplicate vote blocked by UNIQUE constraint.',
        );
        res.status(409).json({
          error: 'A verified vote has already been recorded for this mobile number.',
        });
        return;
      }
      res.status(500).json({ error: 'Unable to record vote. Please try again.' });
      return;
    }

    const updatedPoll = getPollSnapshot(false);
    broadcastPollUpdate();

    res.json({
      ok: true,
      receiptCode,
      votedCandidateId: candidate.id,
      votedCandidateName: candidate.name,
      recordedAt: nowIso,
      poll: updatedPoll,
    });
  });

  // Public Contact Form submission
  app.post('/api/contact', (req, res) => {
    const clientIp = getClientIp(req);
    const ipHash = hashSensitiveValue(`ip:${clientIp}`);

    if (!checkSlidingRateLimit(`contact:${ipHash}`, 5, 15 * 60 * 1000)) {
      res.status(429).json({ error: 'Too many messages sent. Please try again later.' });
      return;
    }

    const body = req.body as {
      name?: string;
      email?: string;
      subject?: string;
      message?: string;
    };

    const name = String(body.name || '').trim();
    const email = String(body.email || '').trim();
    const subject = String(body.subject || '').trim();
    const message = String(body.message || '').trim();

    if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || subject.length < 3 || message.length < 10) {
      res.status(400).json({
        error: 'Please provide your name, a valid email address, a subject, and a message (at least 10 characters).',
      });
      return;
    }

    db.prepare(
      'INSERT INTO contact_messages (name, email, subject, message, created_at) VALUES (?, ?, ?, ?, ?)',
    ).run(name.slice(0, 120), email.slice(0, 160), subject.slice(0, 180), message.slice(0, 3000), new Date().toISOString());

    res.json({ ok: true });
  });

  // Admin Bootstrap & Auth Status
  app.get('/api/admin/status', (_req, res) => {
    const envActive = isEnvPasscodeConfigured();
    const row = db
      .prepare('SELECT id FROM admin_credentials WHERE id = 1')
      .get();
    res.json({
      initialized: envActive || Boolean(row),
      envPasscodeActive: envActive,
    });
  });

  // One-time first-run admin claim when ADMIN_PASSCODE env is unset
  app.post('/api/admin/setup', (req, res) => {
    if (isEnvPasscodeConfigured()) {
      res.status(403).json({
        error: 'Admin passcode is managed via server environment configuration.',
      });
      return;
    }

    const existing = db
      .prepare('SELECT id FROM admin_credentials WHERE id = 1')
      .get();
    if (existing) {
      res.status(409).json({
        error: 'Admin account has already been claimed. Please sign in.',
      });
      return;
    }

    const body = req.body as { email?: string; password?: string };
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Enter a valid administrator email address.' });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({ error: 'Administrator password must be at least 8 characters.' });
      return;
    }

    const passwordHash = hashPassword(password);
    db.prepare(
      'INSERT INTO admin_credentials (id, email, password_hash, created_at) VALUES (1, ?, ?, ?)',
    ).run(email, passwordHash, new Date().toISOString());

    const token = signToken({ role: 'admin', email }, 8 * 60 * 60 * 1000);
    res.json({ ok: true, token, email });
  });

  // Admin Login
  app.post('/api/admin/login', (req, res) => {
    const clientIp = getClientIp(req);
    const ipHash = hashSensitiveValue(`ip:${clientIp}`);

    if (!checkSlidingRateLimit(`admin_login:${ipHash}`, 10, 15 * 60 * 1000)) {
      logSecurityEvent('admin_login_failed', ipHash, 'Admin login rate limit exceeded.');
      res.status(429).json({ error: 'Too many login attempts. Try again in 15 minutes.' });
      return;
    }

    const body = req.body as { email?: string; password?: string };
    const password = String(body.password || '');
    const emailInput = String(body.email || '').trim().toLowerCase();

    if (isEnvPasscodeConfigured()) {
      const envPass = process.env.ADMIN_PASSCODE!.trim();
      const inputDigest = crypto.createHash('sha256').update(password).digest();
      const envDigest = crypto.createHash('sha256').update(envPass).digest();
      if (!crypto.timingSafeEqual(inputDigest, envDigest)) {
        logSecurityEvent('admin_login_failed', ipHash, 'Invalid ADMIN_PASSCODE attempt.');
        res.status(401).json({ error: 'Invalid administrator credentials.' });
        return;
      }
      const adminEmail = emailInput || 'admin@up2027poll.local';
      const token = signToken({ role: 'admin', email: adminEmail }, 8 * 60 * 60 * 1000);
      res.json({ ok: true, token, email: adminEmail });
      return;
    }

    const stored = db
      .prepare('SELECT email, password_hash FROM admin_credentials WHERE id = 1')
      .get() as { email: string; password_hash: string } | undefined;

    if (!stored) {
      res.status(409).json({ error: 'Admin account not yet configured.' });
      return;
    }

    if (emailInput && emailInput !== stored.email) {
      logSecurityEvent('admin_login_failed', ipHash, 'Admin login email mismatch.');
      res.status(401).json({ error: 'Invalid administrator credentials.' });
      return;
    }

    if (!verifyPassword(password, stored.password_hash)) {
      logSecurityEvent('admin_login_failed', ipHash, 'Admin login password mismatch.');
      res.status(401).json({ error: 'Invalid administrator credentials.' });
      return;
    }

    const token = signToken({ role: 'admin', email: stored.email }, 8 * 60 * 60 * 1000);
    res.json({ ok: true, token, email: stored.email });
  });

  // Protected Admin Routes
  app.get('/api/admin/overview', requireAdmin, (_req, res) => {
    const poll = getPollSnapshot(true);
    const securityEvents = db
      .prepare('SELECT id, event_type, ip_hash, details, created_at FROM security_events ORDER BY id DESC LIMIT 50')
      .all();
    const contactMessages = db
      .prepare('SELECT id, name, email, subject, message, created_at FROM contact_messages ORDER BY id DESC LIMIT 50')
      .all();
    const dayAgoIso = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const votesLast24h = (
      db
        .prepare('SELECT COUNT(*) as count FROM votes WHERE created_at > ?')
        .get(dayAgoIso) as { count: number }
    ).count;

    res.json({
      poll,
      securityEvents,
      contactMessages,
      votesLast24h,
    });
  });

  app.post('/api/admin/upload', requireAdmin, (req, res) => {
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

  app.post('/api/admin/candidates', requireAdmin, (req, res) => {
    const body = req.body as {
      name?: string;
      party?: string;
      partyShort?: string;
      photoUrl?: string;
      photoAttribution?: string;
      shortBio?: string;
      politicalBackground?: string;
      previousPositions?: string[];
      achievements?: string[];
      constituency?: string;
      isActive?: boolean;
      displayOrder?: number;
    };

    const name = String(body.name || '').trim();
    const party = String(body.party || '').trim();
    const partyShort = String(body.partyShort || '').trim();
    const photoUrl = String(body.photoUrl || '').trim();
    const shortBio = String(body.shortBio || '').trim();
    const politicalBackground = String(body.politicalBackground || '').trim();

    if (!name || !party || !partyShort || !shortBio || !politicalBackground) {
      res.status(400).json({
        error: 'Name, party, party abbreviation, short biography, and political background are required.',
      });
      return;
    }

    if (!isValidImageUrlOrPath(photoUrl)) {
      res.status(400).json({
        error: 'Provide a valid uploaded photo path or https:// image URL.',
      });
      return;
    }

    const created = upsertCandidate({
      name,
      party,
      partyShort,
      photoUrl,
      photoAttribution: String(body.photoAttribution || '').trim(),
      shortBio,
      politicalBackground,
      previousPositions: Array.isArray(body.previousPositions)
        ? body.previousPositions.map((s) => String(s).trim()).filter(Boolean)
        : [],
      achievements: Array.isArray(body.achievements)
        ? body.achievements.map((s) => String(s).trim()).filter(Boolean)
        : [],
      constituency: String(body.constituency || '').trim() || 'Uttar Pradesh',
      isActive: body.isActive !== false,
      displayOrder: Number.isFinite(Number(body.displayOrder))
        ? Number(body.displayOrder)
        : 50,
    });

    broadcastPollUpdate();
    res.json({ ok: true, candidate: created });
  });

  app.put('/api/admin/candidates/:id', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid candidate ID.' });
      return;
    }
    const exists = db.prepare('SELECT id FROM candidates WHERE id = ?').get(id);
    if (!exists) {
      res.status(404).json({ error: 'Candidate not found.' });
      return;
    }

    const body = req.body as {
      name?: string;
      party?: string;
      partyShort?: string;
      photoUrl?: string;
      photoAttribution?: string;
      shortBio?: string;
      politicalBackground?: string;
      previousPositions?: string[];
      achievements?: string[];
      constituency?: string;
      isActive?: boolean;
      displayOrder?: number;
    };

    const name = String(body.name || '').trim();
    const party = String(body.party || '').trim();
    const partyShort = String(body.partyShort || '').trim();
    const photoUrl = String(body.photoUrl || '').trim();
    const shortBio = String(body.shortBio || '').trim();
    const politicalBackground = String(body.politicalBackground || '').trim();

    if (!name || !party || !partyShort || !shortBio || !politicalBackground) {
      res.status(400).json({
        error: 'Name, party, party abbreviation, short biography, and political background are required.',
      });
      return;
    }

    if (!isValidImageUrlOrPath(photoUrl)) {
      res.status(400).json({
        error: 'Provide a valid uploaded photo path or https:// image URL.',
      });
      return;
    }

    const updated = upsertCandidate({
      id,
      name,
      party,
      partyShort,
      photoUrl,
      photoAttribution: String(body.photoAttribution || '').trim(),
      shortBio,
      politicalBackground,
      previousPositions: Array.isArray(body.previousPositions)
        ? body.previousPositions.map((s) => String(s).trim()).filter(Boolean)
        : [],
      achievements: Array.isArray(body.achievements)
        ? body.achievements.map((s) => String(s).trim()).filter(Boolean)
        : [],
      constituency: String(body.constituency || '').trim() || 'Uttar Pradesh',
      isActive: body.isActive !== false,
      displayOrder: Number.isFinite(Number(body.displayOrder))
        ? Number(body.displayOrder)
        : 50,
    });

    broadcastPollUpdate();
    res.json({ ok: true, candidate: updated });
  });

  app.patch('/api/admin/candidates/:id/toggle', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid candidate ID.' });
      return;
    }
    const row = db
      .prepare('SELECT is_active FROM candidates WHERE id = ?')
      .get(id) as { is_active: number } | undefined;
    if (!row) {
      res.status(404).json({ error: 'Candidate not found.' });
      return;
    }
    const nextActive = row.is_active === 1 ? 0 : 1;
    db.prepare('UPDATE candidates SET is_active = ?, updated_at = ? WHERE id = ?').run(
      nextActive,
      new Date().toISOString(),
      id,
    );
    broadcastPollUpdate();
    res.json({ ok: true, isActive: nextActive === 1 });
  });

  app.put('/api/admin/settings', requireAdmin, (req, res) => {
    const body = req.body as {
      title?: string;
      subtitle?: string;
      isOpen?: boolean;
      requireOtp?: boolean;
      maxVotesPerIpHour?: number;
    };

    const current = getPollSettings();
    const title = String(body.title ?? current.title).trim() || current.title;
    const subtitle = String(body.subtitle ?? current.subtitle).trim() || current.subtitle;
    const isOpen = typeof body.isOpen === 'boolean' ? body.isOpen : current.isOpen;
    const requireOtp =
      typeof body.requireOtp === 'boolean' ? body.requireOtp : current.requireOtp;
    const maxVotesPerIpHour = Math.max(
      1,
      Math.min(100, Number(body.maxVotesPerIpHour ?? current.maxVotesPerIpHour) || 10),
    );
    const updatedAt = new Date().toISOString();

    db.prepare(
      `UPDATE poll_settings
       SET title = ?, subtitle = ?, is_open = ?, require_otp = ?, max_votes_per_ip_hour = ?, updated_at = ?
       WHERE id = 1`,
    ).run(title, subtitle, isOpen ? 1 : 0, requireOtp ? 1 : 0, maxVotesPerIpHour, updatedAt);

    broadcastPollUpdate();
    res.json({ ok: true, settings: getPollSettings() });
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
