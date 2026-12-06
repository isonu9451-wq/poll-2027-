import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { INITIAL_UP_CANDIDATES } from '../shared/candidatesSeed';
import {
  buildVoteSubmissionPayload,
  calculateCandidateRankings,
  DEFAULT_POLL_ID,
  isValidImageUrlOrPath,
  slugifyCandidateName,
  type CandidateRecord,
  type PollResponse,
  type PollSettings,
} from '../shared/pollLogic';
import {
  buildFirestoreErrorInfo,
  db,
  handleFirestoreError,
  OperationType,
} from './firebase';

export class VoteUserError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'VoteUserError';
  }
}

export interface SubmittedVoteRecord {
  mobileNumber: string;
  candidateId: string;
  candidateName: string;
  pollId: string;
  submittedAt: string;
}

export interface ContactMessageRecord {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  createdAt: string;
}

export const DEFAULT_POLL_SETTINGS: PollSettings = {
  pollId: DEFAULT_POLL_ID,
  title: 'WHO SHOULD LEAD UTTAR PRADESH?',
  subtitle: 'Uttar Pradesh 2027 – Public Choice',
  isOpen: true,
  updatedAt: new Date(0).toISOString(),
};

export function getSeededCandidateRecords(): CandidateRecord[] {
  const baselineIso = '2026-01-01T00:00:00.000Z';
  return INITIAL_UP_CANDIDATES.map((c, idx) => ({
    id: idx + 1,
    docId: String(idx + 1),
    slug: c.slug,
    name: c.name,
    party: c.party,
    partyShort: c.partyShort,
    photoUrl: c.photoUrl,
    photoAttribution: c.photoAttribution,
    shortBio: c.shortBio,
    politicalBackground: c.politicalBackground,
    previousPositions: c.previousPositions,
    achievements: c.achievements,
    constituency: c.constituency,
    isActive: true,
    displayOrder: c.displayOrder,
    createdAt: baselineIso,
    updatedAt: baselineIso,
  }));
}

function timestampToIso(value: unknown, fallback: string): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string' && value.trim()) {
    return value;
  }
  return fallback;
}

function generateBallotId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID().replace(/-/g, '');
  }
  return `ballot_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 14)}`;
}

export function subscribePublicPoll(
  pollId: string,
  includeInactive: boolean,
  onUpdate: (snapshot: PollResponse) => void,
  onError: (message: string) => void,
): Unsubscribe {
  let settings: PollSettings = { ...DEFAULT_POLL_SETTINGS, pollId };
  let seededInFirestore = false;
  let firestoreCandidates: CandidateRecord[] = [];
  let talliesByCandidateId: Record<string, { votes: number; updatedAt: string }> = {};

  let pollLoaded = false;
  let candidatesLoaded = false;
  let talliesLoaded = false;

  const emit = () => {
    if (!pollLoaded || !candidatesLoaded || !talliesLoaded) {
      return;
    }

    const baseCandidates =
      firestoreCandidates.length > 0
        ? firestoreCandidates
        : getSeededCandidateRecords();

    const voteCounts: Record<number, number> = {};
    let latestUpdate = settings.updatedAt;

    for (const c of baseCandidates) {
      const key = c.docId || String(c.id);
      const tally = talliesByCandidateId[key];
      voteCounts[c.id] = tally ? tally.votes : 0;
      if (tally && tally.updatedAt > latestUpdate) {
        latestUpdate = tally.updatedAt;
      }
    }

    const { totalVotes, topThree, remaining, ranked } = calculateCandidateRankings(
      baseCandidates,
      voteCounts,
      includeInactive,
    );

    onUpdate({
      settings,
      totalVotes,
      lastUpdated:
        latestUpdate === DEFAULT_POLL_SETTINGS.updatedAt
          ? new Date().toISOString()
          : latestUpdate,
      topThree,
      remaining,
      candidates: ranked,
      seededInFirestore,
    });
  };

  const pollPath = `polls/${pollId}`;
  const unsubPoll = onSnapshot(
    doc(db, 'polls', pollId),
    (snap) => {
      pollLoaded = true;
      if (snap.exists()) {
        const d = snap.data();
        settings = {
          pollId,
          title:
            typeof d.title === 'string' && d.title.trim()
              ? d.title
              : DEFAULT_POLL_SETTINGS.title,
          subtitle:
            typeof d.subtitle === 'string' && d.subtitle.trim()
              ? d.subtitle
              : DEFAULT_POLL_SETTINGS.subtitle,
          isOpen: typeof d.isOpen === 'boolean' ? d.isOpen : true,
          updatedAt: timestampToIso(d.updatedAt, new Date().toISOString()),
        };
      } else {
        settings = { ...DEFAULT_POLL_SETTINGS, pollId };
      }
      emit();
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, pollPath);
      } catch {
        onError('Unable to load poll settings from Firestore.');
      }
    },
  );

  const candidatesPath = `polls/${pollId}/candidates`;
  const unsubCandidates = onSnapshot(
    query(collection(db, 'polls', pollId, 'candidates'), limit(50)),
    (snap) => {
      candidatesLoaded = true;
      seededInFirestore = !snap.empty;
      const mapped: CandidateRecord[] = [];
      snap.forEach((docSnap) => {
        const d = docSnap.data();
        const numericId =
          typeof d.numericId === 'number' && Number.isFinite(d.numericId)
            ? d.numericId
            : Number(docSnap.id) || mapped.length + 1;
        mapped.push({
          id: numericId,
          docId: docSnap.id,
          slug: String(d.slug || slugifyCandidateName(String(d.name || docSnap.id))),
          name: String(d.name || ''),
          party: String(d.party || ''),
          partyShort: String(d.partyShort || ''),
          photoUrl: String(d.photoUrl || ''),
          photoAttribution: String(d.photoAttribution || ''),
          shortBio: String(d.shortBio || ''),
          politicalBackground: String(d.politicalBackground || ''),
          previousPositions: Array.isArray(d.previousPositions)
            ? d.previousPositions.map((s) => String(s))
            : [],
          achievements: Array.isArray(d.achievements)
            ? d.achievements.map((s) => String(s))
            : [],
          constituency: String(d.constituency || 'Uttar Pradesh'),
          isActive: d.isActive !== false,
          displayOrder:
            typeof d.displayOrder === 'number' ? d.displayOrder : numericId,
          createdAt: timestampToIso(d.updatedAt, '2026-01-01T00:00:00.000Z'),
          updatedAt: timestampToIso(d.updatedAt, '2026-01-01T00:00:00.000Z'),
        });
      });
      firestoreCandidates = mapped;
      emit();
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, candidatesPath);
      } catch {
        onError('Unable to load candidate profiles from Firestore.');
      }
    },
  );

  const talliesPath = `polls/${pollId}/tallies`;
  const unsubTallies = onSnapshot(
    query(collection(db, 'polls', pollId, 'tallies'), limit(50)),
    (snap) => {
      talliesLoaded = true;
      const nextTallies: Record<string, { votes: number; updatedAt: string }> = {};
      snap.forEach((docSnap) => {
        const d = docSnap.data();
        nextTallies[docSnap.id] = {
          votes: typeof d.votes === 'number' && d.votes >= 0 ? d.votes : 0,
          updatedAt: timestampToIso(d.updatedAt, ''),
        };
      });
      talliesByCandidateId = nextTallies;
      emit();
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, talliesPath);
      } catch {
        onError('Unable to load live vote standings from Firestore.');
      }
    },
  );

  return () => {
    unsubPoll();
    unsubCandidates();
    unsubTallies();
  };
}

export async function submitMobileVote(params: {
  pollId?: string;
  candidateId: string | number;
  candidateName: string;
  mobileInput: string;
}): Promise<{
  mobileNumber: string;
  candidateId: string;
  candidateName: string;
  pollId: string;
}> {
  const payload = buildVoteSubmissionPayload({
    mobileInput: params.mobileInput,
    candidateId: params.candidateId,
    candidateName: params.candidateName,
    pollId: params.pollId || DEFAULT_POLL_ID,
  });

  if (!payload) {
    throw new VoteUserError(
      'Enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.',
    );
  }

  const ballotId = generateBallotId();
  const pollRef = doc(db, 'polls', payload.pollId);
  const candidateRef = doc(
    db,
    'polls',
    payload.pollId,
    'candidates',
    payload.candidateId,
  );
  const tallyRef = doc(
    db,
    'polls',
    payload.pollId,
    'tallies',
    payload.candidateId,
  );
  const voteRef = doc(
    db,
    'polls',
    payload.pollId,
    'votes',
    payload.mobileNumber,
  );
  const ballotRef = doc(db, 'polls', payload.pollId, 'ballots', ballotId);

  try {
    await runTransaction(db, async (tx) => {
      const [pollSnap, candSnap, tallySnap] = await Promise.all([
        tx.get(pollRef),
        tx.get(candidateRef),
        tx.get(tallyRef),
      ]);

      if (pollSnap.exists() && pollSnap.data().isOpen === false) {
        throw new VoteUserError(
          'Voting is currently closed by the poll administrator.',
        );
      }

      if (candSnap.exists() && candSnap.data().isActive === false) {
        throw new VoteUserError(
          'Selected candidate is not currently active in this poll.',
        );
      }

      const authoritativeName = candSnap.exists()
        ? String(candSnap.data().name || payload.candidateName).slice(0, 120)
        : payload.candidateName.slice(0, 120);

      tx.set(voteRef, {
        mobileNumber: payload.mobileNumber,
        candidateId: payload.candidateId,
        candidateName: authoritativeName,
        pollId: payload.pollId,
        ballotId,
        submittedAt: serverTimestamp(),
      });

      tx.set(ballotRef, {
        ballotId,
        pollId: payload.pollId,
        candidateId: payload.candidateId,
        mobileNumber: payload.mobileNumber,
        submittedAt: serverTimestamp(),
      });

      if (tallySnap.exists()) {
        const currentVotes = Number(tallySnap.data().votes ?? 0);
        tx.update(tallyRef, {
          votes: currentVotes + 1,
          lastBallotId: ballotId,
          updatedAt: serverTimestamp(),
        });
      } else {
        tx.set(tallyRef, {
          pollId: payload.pollId,
          candidateId: payload.candidateId,
          votes: 1,
          lastBallotId: ballotId,
          updatedAt: serverTimestamp(),
        });
      }
    });

    return {
      mobileNumber: payload.mobileNumber,
      candidateId: payload.candidateId,
      candidateName: payload.candidateName,
      pollId: payload.pollId,
    };
  } catch (err) {
    if (err instanceof VoteUserError) {
      throw err;
    }

    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code: unknown }).code)
        : '';
    const msg = err instanceof Error ? err.message : String(err);

    if (
      code === 'permission-denied' ||
      code === 'already-exists' ||
      msg.includes('Missing or insufficient permissions')
    ) {
      const info = buildFirestoreErrorInfo(
        err,
        OperationType.WRITE,
        `polls/${payload.pollId}/votes/${payload.mobileNumber}`,
      );
      console.warn('Vote rejected by Firestore rules:', JSON.stringify(info));
      throw new VoteUserError(
        'A vote has already been submitted for this mobile number in this poll.',
      );
    }

    handleFirestoreError(
      err,
      OperationType.WRITE,
      `polls/${payload.pollId}/votes/${payload.mobileNumber}`,
    );
  }
}

export async function submitContactMessage(input: {
  name: string;
  email: string;
  subject: string;
  message: string;
}): Promise<void> {
  const name = input.name.trim().slice(0, 120);
  const email = input.email.trim().slice(0, 160);
  const subject = input.subject.trim().slice(0, 180);
  const message = input.message.trim().slice(0, 3000);

  if (
    name.length < 2 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    subject.length < 3 ||
    message.length < 10
  ) {
    throw new VoteUserError(
      'Please provide your name, a valid email address, a subject, and a message (at least 10 characters).',
    );
  }

  const msgId = `msg_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  const path = `contact_messages/${msgId}`;
  try {
    await setDoc(doc(db, 'contact_messages', msgId), {
      name,
      email,
      subject,
      message,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function verifyAdminAccess(pollId = DEFAULT_POLL_ID): Promise<boolean> {
  try {
    const q = query(collection(db, 'polls', pollId, 'votes'), limit(1));
    await getDocs(q);
    return true;
  } catch (err) {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code: unknown }).code)
        : '';
    if (code === 'permission-denied') {
      return false;
    }
    throw err;
  }
}

export async function fetchAdminVotes(
  pollId = DEFAULT_POLL_ID,
  maxRows = 100,
): Promise<SubmittedVoteRecord[]> {
  const path = `polls/${pollId}/votes`;
  try {
    const q = query(
      collection(db, 'polls', pollId, 'votes'),
      orderBy('submittedAt', 'desc'),
      limit(maxRows),
    );
    const snap = await getDocs(q);
    const rows: SubmittedVoteRecord[] = [];
    snap.forEach((docSnap) => {
      const d = docSnap.data();
      rows.push({
        mobileNumber: String(d.mobileNumber || docSnap.id),
        candidateId: String(d.candidateId || ''),
        candidateName: String(d.candidateName || ''),
        pollId: String(d.pollId || pollId),
        submittedAt: timestampToIso(d.submittedAt, ''),
      });
    });
    return rows;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchAdminContactMessages(
  maxRows = 50,
): Promise<ContactMessageRecord[]> {
  const path = 'contact_messages';
  try {
    const q = query(
      collection(db, 'contact_messages'),
      orderBy('createdAt', 'desc'),
      limit(maxRows),
    );
    const snap = await getDocs(q);
    const rows: ContactMessageRecord[] = [];
    snap.forEach((docSnap) => {
      const d = docSnap.data();
      rows.push({
        id: docSnap.id,
        name: String(d.name || ''),
        email: String(d.email || ''),
        subject: String(d.subject || ''),
        message: String(d.message || ''),
        createdAt: timestampToIso(d.createdAt, ''),
      });
    });
    return rows;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function seedPollAndCandidatesInFirestore(
  pollId = DEFAULT_POLL_ID,
): Promise<void> {
  const path = `polls/${pollId}`;
  try {
    const batch = writeBatch(db);
    const pollRef = doc(db, 'polls', pollId);
    const pollSnap = await getDoc(pollRef);

    if (!pollSnap.exists()) {
      batch.set(pollRef, {
        pollId,
        title: DEFAULT_POLL_SETTINGS.title,
        subtitle: DEFAULT_POLL_SETTINGS.subtitle,
        isOpen: true,
        updatedAt: serverTimestamp(),
      });
    }

    const seeded = getSeededCandidateRecords();
    for (const c of seeded) {
      const cid = String(c.id);
      const candRef = doc(db, 'polls', pollId, 'candidates', cid);
      const candSnap = await getDoc(candRef);
      if (!candSnap.exists()) {
        batch.set(candRef, {
          candidateId: cid,
          numericId: c.id,
          slug: c.slug,
          name: c.name,
          party: c.party,
          partyShort: c.partyShort,
          photoUrl: c.photoUrl,
          photoAttribution: c.photoAttribution,
          shortBio: c.shortBio,
          politicalBackground: c.politicalBackground,
          previousPositions: c.previousPositions.slice(0, 20),
          achievements: c.achievements.slice(0, 20),
          constituency: c.constituency,
          isActive: true,
          displayOrder: c.displayOrder,
          updatedAt: serverTimestamp(),
        });
      }

      const tallyRef = doc(db, 'polls', pollId, 'tallies', cid);
      const tallySnap = await getDoc(tallyRef);
      if (!tallySnap.exists()) {
        batch.set(tallyRef, {
          pollId,
          candidateId: cid,
          votes: 0,
          lastBallotId: `admin_seed_${cid}_00000001`,
          updatedAt: serverTimestamp(),
        });
      }
    }

    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function saveCandidateInFirestore(
  pollId: string,
  input: {
    candidateId?: string;
    numericId: number;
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
  },
): Promise<void> {
  const name = input.name.trim().slice(0, 120);
  const party = input.party.trim().slice(0, 140);
  const partyShort = input.partyShort.trim().slice(0, 24);
  const photoUrl = input.photoUrl.trim().slice(0, 500);
  const photoAttribution = (input.photoAttribution || '').trim().slice(0, 240);
  const shortBio = input.shortBio.trim().slice(0, 600);
  const politicalBackground = input.politicalBackground.trim().slice(0, 1500);
  const constituency = (input.constituency || 'Uttar Pradesh').trim().slice(0, 120);
  const previousPositions = input.previousPositions
    .map((s) => s.trim().slice(0, 240))
    .filter(Boolean)
    .slice(0, 20);
  const achievements = input.achievements
    .map((s) => s.trim().slice(0, 240))
    .filter(Boolean)
    .slice(0, 20);
  const displayOrder = Math.max(
    1,
    Math.min(10000, Math.round(Number(input.displayOrder) || 50)),
  );
  const numericId = Math.max(1, Math.round(Number(input.numericId) || 1));
  const slug = slugifyCandidateName(name).slice(0, 120) || `candidate-${numericId}`;
  const candidateId = input.candidateId || String(numericId);

  if (
    name.length < 2 ||
    party.length < 2 ||
    partyShort.length < 1 ||
    shortBio.length < 5 ||
    politicalBackground.length < 5
  ) {
    throw new VoteUserError(
      'Name, party, party acronym, short biography (5+ chars), and political background (5+ chars) are required.',
    );
  }

  if (!isValidImageUrlOrPath(photoUrl)) {
    throw new VoteUserError(
      'Provide a valid uploaded photo path (/uploads/...) or https:// image URL.',
    );
  }

  const candPath = `polls/${pollId}/candidates/${candidateId}`;
  try {
    const batch = writeBatch(db);
    const candRef = doc(db, 'polls', pollId, 'candidates', candidateId);
    batch.set(candRef, {
      candidateId,
      numericId,
      slug,
      name,
      party,
      partyShort,
      photoUrl,
      photoAttribution,
      shortBio,
      politicalBackground,
      previousPositions,
      achievements,
      constituency,
      isActive: input.isActive,
      displayOrder,
      updatedAt: serverTimestamp(),
    });

    const tallyRef = doc(db, 'polls', pollId, 'tallies', candidateId);
    const tallySnap = await getDoc(tallyRef);
    if (!tallySnap.exists()) {
      batch.set(tallyRef, {
        pollId,
        candidateId,
        votes: 0,
        lastBallotId: `admin_init_${candidateId}_00000001`.slice(0, 64),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, candPath);
  }
}

export async function toggleCandidateInFirestore(
  pollId: string,
  candidate: CandidateRecord,
): Promise<void> {
  const cid = candidate.docId || String(candidate.id);
  const candPath = `polls/${pollId}/candidates/${cid}`;
  try {
    const candRef = doc(db, 'polls', pollId, 'candidates', cid);
    const snap = await getDoc(candRef);
    if (!snap.exists()) {
      await seedPollAndCandidatesInFirestore(pollId);
    }
    await updateDoc(candRef, {
      isActive: !candidate.isActive,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, candPath);
  }
}

export async function savePollSettingsInFirestore(
  pollId: string,
  input: {
    title: string;
    subtitle: string;
    isOpen: boolean;
  },
): Promise<void> {
  const title = input.title.trim().slice(0, 140);
  const subtitle = input.subtitle.trim().slice(0, 180);
  if (title.length < 3 || subtitle.length < 3) {
    throw new VoteUserError(
      'Homepage heading and subtitle must be at least 3 characters long.',
    );
  }

  const pollPath = `polls/${pollId}`;
  try {
    await setDoc(doc(db, 'polls', pollId), {
      pollId,
      title,
      subtitle,
      isOpen: Boolean(input.isOpen),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, pollPath);
  }
}
