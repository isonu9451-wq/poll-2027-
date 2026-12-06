import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import {
  calculateCandidateRankings,
  slugifyCandidateName,
  type CandidateRecord,
  type PollResponse,
  type PollSettings,
} from '../shared/pollLogic.ts';
import { INITIAL_UP_CANDIDATES } from './seedData.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'up_poll.db');

fs.mkdirSync(DATA_DIR, { recursive: true });

export const db = new DatabaseSync(DB_PATH);

export function initDatabase(): void {
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS candidates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      party TEXT NOT NULL,
      party_short TEXT NOT NULL,
      photo_url TEXT NOT NULL,
      photo_attribution TEXT NOT NULL DEFAULT '',
      short_bio TEXT NOT NULL,
      political_background TEXT NOT NULL,
      previous_positions TEXT NOT NULL DEFAULT '[]',
      achievements TEXT NOT NULL DEFAULT '[]',
      constituency TEXT NOT NULL DEFAULT '',
      is_active INTEGER NOT NULL DEFAULT 1,
      display_order INTEGER NOT NULL DEFAULT 100,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS votes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      candidate_id INTEGER NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
      voter_phone_hash TEXT UNIQUE NOT NULL,
      ip_hash TEXT NOT NULL,
      user_agent_hash TEXT NOT NULL,
      verification_method TEXT NOT NULL DEFAULT 'otp',
      receipt_code TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_votes_candidate ON votes(candidate_id);

    CREATE TABLE IF NOT EXISTS otp_verifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      phone_hash TEXT NOT NULL,
      otp_hash TEXT NOT NULL,
      challenge_token TEXT UNIQUE NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0,
      max_attempts INTEGER NOT NULL DEFAULT 5,
      used INTEGER NOT NULL DEFAULT 0,
      ip_hash TEXT NOT NULL,
      expires_at INTEGER NOT NULL,
      created_at INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_otp_phone ON otp_verifications(phone_hash);

    CREATE TABLE IF NOT EXISTS poll_settings (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      title TEXT NOT NULL,
      subtitle TEXT NOT NULL,
      is_open INTEGER NOT NULL DEFAULT 1,
      require_otp INTEGER NOT NULL DEFAULT 1,
      max_votes_per_ip_hour INTEGER NOT NULL DEFAULT 10,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS security_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      event_type TEXT NOT NULL,
      ip_hash TEXT NOT NULL,
      details TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS contact_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      subject TEXT NOT NULL,
      message TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS admin_credentials (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      email TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS app_config (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);

  const existingPepper = db
    .prepare("SELECT value FROM app_config WHERE key = 'hmac_pepper'")
    .get() as { value: string } | undefined;
  if (!existingPepper) {
    db.prepare("INSERT INTO app_config (key, value) VALUES ('hmac_pepper', ?)").run(
      crypto.randomBytes(32).toString('hex'),
    );
  }

  const now = new Date().toISOString();

  const existingSettings = db
    .prepare('SELECT id FROM poll_settings WHERE id = 1')
    .get();
  if (!existingSettings) {
    db.prepare(
      `INSERT INTO poll_settings (id, title, subtitle, is_open, require_otp, max_votes_per_ip_hour, updated_at)
       VALUES (1, ?, ?, 1, 1, 10, ?)`,
    ).run(
      'WHO SHOULD LEAD UTTAR PRADESH?',
      'Uttar Pradesh 2027 – Public Choice',
      now,
    );
  } else {
    db.prepare(
      'UPDATE poll_settings SET title = ? WHERE id = 1 AND title = ?',
    ).run('WHO SHOULD LEAD UTTAR PRADESH?', "WHO'S YOUR NEXT CM?");
  }

  const countRow = db
    .prepare('SELECT COUNT(*) as total FROM candidates')
    .get() as { total: number };

  if (countRow.total === 0) {
    const insertStmt = db.prepare(`
      INSERT INTO candidates (
        slug, name, party, party_short, photo_url, photo_attribution,
        short_bio, political_background, previous_positions, achievements,
        constituency, is_active, display_order, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)
    `);

    for (const c of INITIAL_UP_CANDIDATES) {
      insertStmt.run(
        c.slug,
        c.name,
        c.party,
        c.partyShort,
        c.photoUrl,
        c.photoAttribution,
        c.shortBio,
        c.politicalBackground,
        JSON.stringify(c.previousPositions),
        JSON.stringify(c.achievements),
        c.constituency,
        c.displayOrder,
        now,
        now,
      );
    }
  }
}

interface RawCandidateRow {
  id: number;
  slug: string;
  name: string;
  party: string;
  party_short: string;
  photo_url: string;
  photo_attribution: string;
  short_bio: string;
  political_background: string;
  previous_positions: string;
  achievements: string;
  constituency: string;
  is_active: number;
  display_order: number;
  created_at: string;
  updated_at: string;
}

function mapCandidateRow(row: RawCandidateRow): CandidateRecord {
  let prevPositions: string[] = [];
  let achievements: string[] = [];
  try {
    prevPositions = JSON.parse(row.previous_positions) as string[];
  } catch {
    prevPositions = [];
  }
  try {
    achievements = JSON.parse(row.achievements) as string[];
  } catch {
    achievements = [];
  }

  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    party: row.party,
    partyShort: row.party_short,
    photoUrl: row.photo_url,
    photoAttribution: row.photo_attribution,
    shortBio: row.short_bio,
    politicalBackground: row.political_background,
    previousPositions: Array.isArray(prevPositions) ? prevPositions : [],
    achievements: Array.isArray(achievements) ? achievements : [],
    constituency: row.constituency,
    isActive: row.is_active === 1,
    displayOrder: row.display_order,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function getPollSettings(): PollSettings {
  const row = db
    .prepare('SELECT * FROM poll_settings WHERE id = 1')
    .get() as {
    title: string;
    subtitle: string;
    is_open: number;
    require_otp: number;
    max_votes_per_ip_hour: number;
    updated_at: string;
  };
  return {
    title: row.title,
    subtitle: row.subtitle,
    isOpen: row.is_open === 1,
    requireOtp: row.require_otp === 1,
    maxVotesPerIpHour: row.max_votes_per_ip_hour,
    updatedAt: row.updated_at,
  };
}

export function getPollSnapshot(includeInactive = false): PollResponse {
  const rows = db
    .prepare('SELECT * FROM candidates ORDER BY display_order ASC, id ASC')
    .all() as unknown as RawCandidateRow[];
  const candidates = rows.map(mapCandidateRow);

  const voteRows = db
    .prepare(
      'SELECT candidate_id, COUNT(*) as count, MAX(created_at) as latest FROM votes GROUP BY candidate_id',
    )
    .all() as Array<{ candidate_id: number; count: number; latest: string }>;

  const voteCounts: Record<number, number> = {};
  let lastVoteAt = '';
  for (const vr of voteRows) {
    voteCounts[vr.candidate_id] = vr.count;
    if (vr.latest && vr.latest > lastVoteAt) {
      lastVoteAt = vr.latest;
    }
  }

  const settings = getPollSettings();
  const { totalVotes, topThree, remaining, ranked } = calculateCandidateRankings(
    candidates,
    voteCounts,
    includeInactive,
  );

  const smsConfigured = Boolean(
    process.env.SMS_WEBHOOK_URL && process.env.SMS_API_KEY,
  );

  return {
    settings,
    totalVotes,
    lastUpdated: lastVoteAt || settings.updatedAt,
    topThree,
    remaining,
    candidates: ranked,
    smsConfigured,
  };
}

export function logSecurityEvent(
  eventType: string,
  ipHash: string,
  details: string,
): void {
  db.prepare(
    'INSERT INTO security_events (event_type, ip_hash, details, created_at) VALUES (?, ?, ?, ?)',
  ).run(eventType, ipHash, details, new Date().toISOString());
}

export function upsertCandidate(input: {
  id?: number;
  name: string;
  party: string;
  partyShort: string;
  photoUrl: string;
  photoAttribution?: string;
  shortBio: string;
  politicalBackground: string;
  previousPositions: string[];
  achievements: string[];
  constituency: string;
  isActive: boolean;
  displayOrder: number;
}): CandidateRecord {
  const now = new Date().toISOString();
  const baseSlug = slugifyCandidateName(input.name) || 'candidate';

  if (input.id) {
    db.prepare(
      `UPDATE candidates SET
        name = ?, party = ?, party_short = ?, photo_url = ?, photo_attribution = ?,
        short_bio = ?, political_background = ?, previous_positions = ?,
        achievements = ?, constituency = ?, is_active = ?, display_order = ?, updated_at = ?
       WHERE id = ?`,
    ).run(
      input.name,
      input.party,
      input.partyShort,
      input.photoUrl,
      input.photoAttribution ?? '',
      input.shortBio,
      input.politicalBackground,
      JSON.stringify(input.previousPositions),
      JSON.stringify(input.achievements),
      input.constituency,
      input.isActive ? 1 : 0,
      input.displayOrder,
      now,
      input.id,
    );
    const updated = db
      .prepare('SELECT * FROM candidates WHERE id = ?')
      .get(input.id) as unknown as RawCandidateRow;
    return mapCandidateRow(updated);
  }

  let slug = baseSlug;
  let suffix = 1;
  while (db.prepare('SELECT id FROM candidates WHERE slug = ?').get(slug)) {
    suffix += 1;
    slug = `${baseSlug}-${suffix}`;
  }

  const result = db
    .prepare(
      `INSERT INTO candidates (
        slug, name, party, party_short, photo_url, photo_attribution,
        short_bio, political_background, previous_positions, achievements,
        constituency, is_active, display_order, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      slug,
      input.name,
      input.party,
      input.partyShort,
      input.photoUrl,
      input.photoAttribution ?? '',
      input.shortBio,
      input.politicalBackground,
      JSON.stringify(input.previousPositions),
      JSON.stringify(input.achievements),
      input.constituency,
      input.isActive ? 1 : 0,
      input.displayOrder,
      now,
      now,
    );

  const created = db
    .prepare('SELECT * FROM candidates WHERE id = ?')
    .get(Number(result.lastInsertRowid)) as unknown as RawCandidateRow;
  return mapCandidateRow(created);
}

export function getHmacPepper(): string {
  const row = db
    .prepare("SELECT value FROM app_config WHERE key = 'hmac_pepper'")
    .get() as { value: string } | undefined;
  return row?.value || '';
}

