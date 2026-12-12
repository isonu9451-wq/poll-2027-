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
