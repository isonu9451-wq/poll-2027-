import {
  getRedirectResult,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithCredential,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type Unsubscribe,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import {
  ALLOWED_CANDIDATE_IDS,
  CANDIDATES,
  type CandidateId,
} from '../config/candidates';
import type { UpRegion } from '../config/districts';
import {
  calculateCandidateStandings,
  createEmptyCandidateVotesMap,
  validateVoteSubmissionInput,
  type CandidateStanding,
  type DistrictStatRecord,
} from '../shared/pollMath';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from './firebase';
import { extractGoogleIdentityFromClaims } from './googleSignInFlow';

export interface PollSnapshot {
  standings: CandidateStanding[];
  totalVotes: number;
  totalVerifiedVotes: number;
  totalBaselineVotes: number;
  districtStatsBySlug: Record<string, DistrictStatRecord>;
  lastUpdated: number;
}

export async function fetchPollSnapshot(): Promise<PollSnapshot> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new Error('Browser is offline.');
  }

  const [candidatesSnap, districtsSnap] = await Promise.all([
    getDocs(query(collection(db, 'candidates'), limit(20))),
    getDocs(query(collection(db, 'districtStats'), limit(100))),
  ]);

  const verifiedCounts: Partial<Record<CandidateId, number>> = {};
  candidatesSnap.forEach((docSnap) => {
    const id = docSnap.id;
    if (ALLOWED_CANDIDATE_IDS.has(id)) {
      const data = docSnap.data();
      const verified =
        typeof data.verifiedVotes === 'number' && Number.isFinite(data.verifiedVotes)
          ? Math.max(0, Math.floor(data.verifiedVotes))
          : 0;
      verifiedCounts[id as CandidateId] = verified;
    }
  });

  const districtStatsBySlug: Record<string, DistrictStatRecord> = {};
  districtsSnap.forEach((docSnap) => {
    const data = docSnap.data();
    const rawMap = (data.candidateVotes ?? {}) as Record<string, unknown>;
    const candidateVotes = createEmptyCandidateVotesMap();
    for (const c of CANDIDATES) {
      const val = rawMap[c.id];
      candidateVotes[c.id] =
        typeof val === 'number' && Number.isFinite(val) ? Math.max(0, Math.floor(val)) : 0;
    }
    const totalVerifiedVotes =
      typeof data.totalVerifiedVotes === 'number' && Number.isFinite(data.totalVerifiedVotes)
        ? Math.max(0, Math.floor(data.totalVerifiedVotes))
        : 0;

    districtStatsBySlug[docSnap.id] = {
      districtSlug: docSnap.id,
      region: (typeof data.region === 'string' ? data.region : 'Awadh') as UpRegion,
      totalVerifiedVotes,
      candidateVotes,
    };
  });

  const computed = calculateCandidateStandings(CANDIDATES, verifiedCounts);

  return {
    ...computed,
    districtStatsBySlug,
    lastUpdated: Date.now(),
  };
}

export interface AuthenticatedGoogleVoter {
  uid: string;
  googleSub: string;
  email: string;
  name: string;
}

export function subscribeToAuthState(
  onChange: (user: User | null) => void,
): Unsubscribe {
  return onAuthStateChanged(auth, onChange);
}

export async function resolveAuthenticatedGoogleVoter(
  user: User,
): Promise<AuthenticatedGoogleVoter> {
  const tokenResult = await user.getIdTokenResult();
  const firebaseClaims = tokenResult.claims?.firebase as
    | { sign_in_provider?: string; identities?: Record<string, unknown[]> }
    | undefined;

  const claimGoogleIds = Array.isArray(firebaseClaims?.identities?.['google.com'])
    ? firebaseClaims.identities['google.com']
    : [];
  const providerUids = user.providerData
    .filter((p) => p.providerId === 'google.com')
    .map((p) => p.uid);

  return extractGoogleIdentityFromClaims({
    uid: user.uid,
    email: user.email,
    emailVerified: user.emailVerified,
    displayName: user.displayName,
    signInProvider: tokenResult.signInProvider ?? firebaseClaims?.sign_in_provider,
    providerUids,
    claimGoogleIds,
  });
}

/**
 * Starts Google OAuth sign-in via Firebase Auth's popup flow.
 * Must be invoked directly inside a user click/tap handler so mobile browsers
 * (Android Chrome and iPhone Safari) retain user activation.
 */
export async function signInWithGooglePopup(): Promise<AuthenticatedGoogleVoter> {
  const result = await signInWithPopup(auth, googleProvider);
  return resolveAuthenticatedGoogleVoter(result.user);
}

export async function startGoogleRedirectSignIn(): Promise<void> {
  await signInWithRedirect(auth, googleProvider);
}

export async function consumeGoogleRedirectResult(): Promise<AuthenticatedGoogleVoter | null> {
  const result = await getRedirectResult(auth);
  if (!result) return null;
  return resolveAuthenticatedGoogleVoter(result.user);
}

export async function signInFirebaseWithGoogleCredential(
  credential: string,
): Promise<void> {
  const oauthCredential = GoogleAuthProvider.credential(credential);
  await signInWithCredential(auth, oauthCredential);
}

export async function signOutFirebaseSession(): Promise<void> {
  try {
    await signOut(auth);
  } catch {
    // Ignore cleanup signout failures
  }
}

export async function checkUserAlreadyVoted(
  uid: string,
  googleSub?: string,
): Promise<boolean> {
  try {
    const uidSnap = await getDoc(doc(db, 'votes', uid));
    if (uidSnap.exists()) {
      return true;
    }

    if (
      googleSub &&
      /^[0-9]{10,32}$/.test(googleSub) &&
      googleSub !== uid
    ) {
      const legacySnap = await getDoc(doc(db, 'votes', googleSub));
      return legacySnap.exists();
    }

    return false;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `votes/${uid}`);
  }
}

export async function submitVerifiedVoteTransaction(params: {
  uid: string;
  googleSub: string;
  candidateId: CandidateId;
  age: number;
  districtSlug: string;
  region: UpRegion;
  voteProofId: string;
}): Promise<void> {
  const { uid, googleSub, age, voteProofId } = params;
  const validation = validateVoteSubmissionInput({
    candidateId: params.candidateId,
    age,
    districtSlug: params.districtSlug,
  });
  if (!validation.ok) {
    throw new Error(validation.error);
  }
  if (!auth.currentUser || auth.currentUser.uid !== uid) {
    throw new Error('Your Google Sign-In session expired. Please sign in again.');
  }

  const { candidateId, districtSlug, region } = validation;
  const voteRef = doc(db, 'votes', uid);
  const hasLegacySub = /^[0-9]{10,32}$/.test(googleSub) && googleSub !== uid;
  const legacyVoteRef = hasLegacySub ? doc(db, 'votes', googleSub) : null;
  const candidateRef = doc(db, 'candidates', candidateId);
  const districtRef = doc(db, 'districtStats', districtSlug);

  try {
    await runTransaction(db, async (tx) => {
      const [voteSnap, legacyVoteSnap, candidateSnap, districtSnap] = await Promise.all([
        tx.get(voteRef),
        legacyVoteRef ? tx.get(legacyVoteRef) : Promise.resolve(null),
        tx.get(candidateRef),
        tx.get(districtRef),
      ]);

      if (voteSnap.exists() || legacyVoteSnap?.exists()) {
        throw new Error('ALREADY_VOTED');
      }

      const prevCandidateVerified = candidateSnap.exists()
        ? Math.max(0, Math.floor(Number(candidateSnap.data().verifiedVotes ?? 0)))
        : 0;

      const prevDistrictTotal = districtSnap.exists()
        ? Math.max(0, Math.floor(Number(districtSnap.data().totalVerifiedVotes ?? 0)))
        : 0;

      const prevCandidateVotesRaw = districtSnap.exists()
        ? ((districtSnap.data().candidateVotes ?? {}) as Record<string, unknown>)
        : {};
      const nextCandidateVotes = createEmptyCandidateVotesMap();
      for (const c of CANDIDATES) {
        const val = prevCandidateVotesRaw[c.id];
        nextCandidateVotes[c.id] =
          typeof val === 'number' && Number.isFinite(val) ? Math.max(0, Math.floor(val)) : 0;
      }
      nextCandidateVotes[candidateId] += 1;

      tx.set(voteRef, {
        uid,
        googleSub,
        candidateId,
        age: validation.age,
        districtSlug,
        region,
        voteProofId,
        createdAt: serverTimestamp(),
      });

      tx.set(candidateRef, {
        candidateId,
        verifiedVotes: prevCandidateVerified + 1,
        lastVoteId: uid,
        updatedAt: serverTimestamp(),
      });

      tx.set(districtRef, {
        districtSlug,
        region,
        totalVerifiedVotes: prevDistrictTotal + 1,
        candidateVotes: nextCandidateVotes,
        lastVoteId: uid,
        updatedAt: serverTimestamp(),
      });
    });
  } catch (err) {
    if (err instanceof Error && err.message === 'ALREADY_VOTED') {
      throw err;
    }
    handleFirestoreError(err, OperationType.WRITE, `votes/${uid}`);
  }
}

export async function submitContactMessage(input: {
  name: string;
  email: string;
  subject: string;
  message: string;
}): Promise<void> {
  const id = `msg_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  try {
    await setDoc(doc(db, 'contact_messages', id), {
      name: input.name.trim(),
      email: input.email.trim(),
      subject: input.subject.trim(),
      message: input.message.trim(),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `contact_messages/${id}`);
  }
}
