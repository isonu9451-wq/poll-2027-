import crypto from 'node:crypto';
import { OAuth2Client, type TokenPayload } from 'google-auth-library';

export interface VerifiedGoogleIdentity {
  googleSub: string;
  email: string;
  name: string;
  picture?: string;
}

export class GoogleAuthError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

const EPHEMERAL_SECRET =
  process.env.VOTE_PROOF_SECRET || crypto.randomBytes(32).toString('hex');

function getVoteProofSecret(): string {
  return process.env.VOTE_PROOF_SECRET || EPHEMERAL_SECRET;
}

const oauthClientCache = new Map<string, OAuth2Client>();

function getOAuthClient(clientId: string): OAuth2Client {
  let client = oauthClientCache.get(clientId);
  if (!client) {
    client = new OAuth2Client(clientId);
    oauthClientCache.set(clientId, client);
  }
  return client;
}

export type TokenVerifierFn = (
  idToken: string,
  audience: string,
) => Promise<TokenPayload | undefined>;

export interface FirebaseIdTokenPayload extends TokenPayload {
  auth_time?: number;
  firebase?: {
    sign_in_provider?: string;
    identities?: Record<string, unknown>;
  };
}

export type FirebaseTokenVerifierFn = (
  idToken: string,
  projectId: string,
) => Promise<FirebaseIdTokenPayload | undefined>;

const FIREBASE_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';

let cachedFirebaseCerts: {
  certs: Record<string, string>;
  expiresAt: number;
} | null = null;

async function getFirebasePublicCerts(): Promise<Record<string, string>> {
  const now = Date.now();
  if (cachedFirebaseCerts && now < cachedFirebaseCerts.expiresAt) {
    return cachedFirebaseCerts.certs;
  }

  const res = await fetch(FIREBASE_CERTS_URL);
  if (!res.ok) {
    throw new Error(`Failed to fetch Firebase public certificates (${res.status}).`);
  }
  const certs = (await res.json()) as Record<string, string>;
  const cacheControl = res.headers.get('cache-control') || '';
  const maxAgeMatch = /max-age=(\d+)/i.exec(cacheControl);
  const maxAgeMs = maxAgeMatch ? Number(maxAgeMatch[1]) * 1000 : 300_000;

  cachedFirebaseCerts = {
    certs,
    expiresAt: now + Math.max(60_000, maxAgeMs),
  };
  return certs;
}

async function defaultVerifyToken(
  idToken: string,
  audience: string,
): Promise<TokenPayload | undefined> {
  const client = getOAuthClient(audience);
  const ticket = await client.verifyIdToken({
    idToken,
    audience,
  });
  return ticket.getPayload();
}

async function defaultVerifyFirebaseToken(
  idToken: string,
  projectId: string,
): Promise<FirebaseIdTokenPayload | undefined> {
  const client = getOAuthClient(projectId);
  const certs = await getFirebasePublicCerts();
  const ticket = await client.verifySignedJwtWithCertsAsync(
    idToken,
    certs,
    projectId,
    [`https://securetoken.google.com/${projectId}`],
  );
  return ticket.getPayload() as FirebaseIdTokenPayload | undefined;
}

export function isValidGoogleSubFormat(sub: unknown): sub is string {
  return typeof sub === 'string' && /^[0-9]{10,32}$/.test(sub);
}

export async function verifyGoogleIdToken(
  credential: unknown,
  googleClientId: string,
  verifyFn: TokenVerifierFn = defaultVerifyToken,
): Promise<VerifiedGoogleIdentity> {
  if (!googleClientId || !googleClientId.trim()) {
    throw new GoogleAuthError(
      503,
      'GOOGLE_AUTH_UNCONFIGURED',
      'Google Sign-In is not configured on the server.',
    );
  }

  const token = typeof credential === 'string' ? credential.trim() : '';
  if (!token || token.split('.').length !== 3) {
    throw new GoogleAuthError(
      400,
      'INVALID_CREDENTIAL_FORMAT',
      'A valid Google Sign-In credential is required.',
    );
  }

  let payload: TokenPayload | undefined;
  try {
    payload = await verifyFn(token, googleClientId.trim());
  } catch {
    throw new GoogleAuthError(
      401,
      'GOOGLE_TOKEN_INVALID',
      'Google Sign-In session expired or could not be verified. Please sign in again.',
    );
  }

  if (!payload) {
    throw new GoogleAuthError(
      401,
      'GOOGLE_TOKEN_EMPTY',
      'Google verification returned an empty identity payload.',
    );
  }

  if (!isValidGoogleSubFormat(payload.sub)) {
    throw new GoogleAuthError(
      401,
      'GOOGLE_SUB_INVALID',
      'Google account identifier format is invalid.',
    );
  }

  if (payload.email_verified !== true || !payload.email) {
    throw new GoogleAuthError(
      403,
      'GOOGLE_EMAIL_UNVERIFIED',
      'A verified Google account email address is required to vote.',
    );
  }

  return {
    googleSub: payload.sub,
    email: payload.email,
    name: payload.name || payload.email,
    picture: payload.picture,
  };
}

export async function verifyFirebaseGoogleIdToken(
  firebaseIdToken: unknown,
  firebaseProjectId: string,
  verifyFn: FirebaseTokenVerifierFn = defaultVerifyFirebaseToken,
): Promise<VerifiedGoogleIdentity> {
  if (!firebaseProjectId || !firebaseProjectId.trim()) {
    throw new GoogleAuthError(
      503,
      'FIREBASE_AUTH_UNCONFIGURED',
      'Firebase Authentication is not configured on the server.',
    );
  }

  const token = typeof firebaseIdToken === 'string' ? firebaseIdToken.trim() : '';
  if (!token || token.split('.').length !== 3) {
    throw new GoogleAuthError(
      400,
      'INVALID_CREDENTIAL_FORMAT',
      'A valid Google Sign-In credential is required.',
    );
  }

  let payload: FirebaseIdTokenPayload | undefined;
  try {
    payload = await verifyFn(token, firebaseProjectId.trim());
  } catch {
    throw new GoogleAuthError(
      401,
      'GOOGLE_TOKEN_INVALID',
      'Google Sign-In session expired or could not be verified. Please sign in again.',
    );
  }

  if (!payload) {
    throw new GoogleAuthError(
      401,
      'GOOGLE_TOKEN_EMPTY',
      'Google verification returned an empty identity payload.',
    );
  }

  if (
    !payload.firebase ||
    payload.firebase.sign_in_provider !== 'google.com' ||
    !payload.firebase.identities ||
    !Array.isArray(payload.firebase.identities['google.com'])
  ) {
    throw new GoogleAuthError(
      403,
      'GOOGLE_PROVIDER_REQUIRED',
      'Google Sign-In is required to cast a vote.',
    );
  }

  const googleSub = payload.firebase.identities['google.com'][0];
  if (!isValidGoogleSubFormat(googleSub)) {
    throw new GoogleAuthError(
      401,
      'GOOGLE_SUB_INVALID',
      'Google account identifier format is invalid.',
    );
  }

  if (payload.email_verified !== true || !payload.email) {
    throw new GoogleAuthError(
      403,
      'GOOGLE_EMAIL_UNVERIFIED',
      'A verified Google account email address is required to vote.',
    );
  }

  return {
    googleSub,
    email: payload.email,
    name: payload.name || payload.email,
    picture: payload.picture,
  };
}

export async function verifyAuthCredential(params: {
  credential?: unknown;
  firebaseIdToken?: unknown;
  googleClientId: string;
  firebaseProjectId: string;
  verifyGoogleFn?: TokenVerifierFn;
  verifyFirebaseFn?: FirebaseTokenVerifierFn;
}): Promise<VerifiedGoogleIdentity> {
  const rawGoogleToken =
    typeof params.credential === 'string' ? params.credential.trim() : '';
  if (rawGoogleToken) {
    return verifyGoogleIdToken(
      rawGoogleToken,
      params.googleClientId,
      params.verifyGoogleFn,
    );
  }

  return verifyFirebaseGoogleIdToken(
    params.firebaseIdToken,
    params.firebaseProjectId,
    params.verifyFirebaseFn,
  );
}

export function mintVoteProofId(input: {
  googleSub: string;
  candidateId: string;
  districtSlug: string;
}): string {
  const nonce = crypto.randomBytes(16).toString('hex');
  const mac = crypto
    .createHmac('sha256', getVoteProofSecret())
    .update(`${input.googleSub}:${input.candidateId}:${input.districtSlug}:${nonce}:${Date.now()}`)
    .digest('base64url');
  return mac;
}
