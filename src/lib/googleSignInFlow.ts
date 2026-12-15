import type { CandidateId, Language } from '../config/candidates';

export const PENDING_GOOGLE_REDIRECT_KEY = 'janmat-pending-google-vote-v1';

export interface PendingGoogleRedirect {
  candidateId: CandidateId;
  createdAt: number;
}

const EMBEDDED_WEBVIEW_RE =
  /\b(FBAN|FBAV|FB_IAB|Instagram|Line|MicroMessenger|WeChat|Snapchat|TikTok|BytedanceWebview|Twitter|LinkedInApp|GSA)\b|(; wv\))/i;

export function isEmbeddedWebViewUserAgent(userAgent?: string): boolean {
  const ua =
    userAgent ??
    (typeof navigator !== 'undefined' ? navigator.userAgent || '' : '');
  if (!ua) return false;
  return EMBEDDED_WEBVIEW_RE.test(ua);
}

export function isStandaloneDisplayMode(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  if (nav.standalone === true) return true;
  if (
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(display-mode: standalone)').matches
  ) {
    return true;
  }
  return false;
}

export function shouldFallbackToRedirect(errorCode: string | undefined): boolean {
  return (
    errorCode === 'auth/popup-blocked' ||
    errorCode === 'auth/operation-not-supported-in-this-environment'
  );
}

export function getFirebaseErrorCode(err: unknown): string | undefined {
  if (
    err &&
    typeof err === 'object' &&
    'code' in err &&
    typeof (err as { code?: unknown }).code === 'string'
  ) {
    return (err as { code: string }).code;
  }
  return undefined;
}

export function formatGoogleAuthError(
  err: unknown,
  lang: Language,
  currentHostname?: string,
): string {
  const code = getFirebaseErrorCode(err);
  const host =
    currentHostname ||
    (typeof window !== 'undefined' ? window.location.hostname : '');

  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return lang === 'hi'
      ? 'Google साइन-इन विंडो पूरी होने से पहले बंद कर दी गई। कृपया फिर से प्रयास करें।'
      : 'Google Sign-In was closed before completing. Please try again.';
  }

  if (code === 'auth/popup-blocked') {
    return lang === 'hi'
      ? 'आपके ब्राउज़र ने Google साइन-इन पॉप-अप ब्लॉक कर दिया। कृपया इस साइट के लिए पॉप-अप अनुमति दें या फिर से टैप करें।'
      : 'Your browser blocked the Google Sign-In popup. Please allow popups for this site and tap again.';
  }

  if (code === 'auth/unauthorized-domain') {
    return lang === 'hi'
      ? `यह डोमेन (${host || 'वर्तमान साइट'}) Firebase Authentication के Authorized Domains में जोड़ा जाना आवश्यक है।`
      : `This domain (${host || 'current host'}) must be added under Firebase Authentication Authorized Domains.`;
  }

  if (code === 'auth/network-request-failed') {
    return lang === 'hi'
      ? 'नेटवर्क त्रुटि के कारण Google साइन-इन पूरा नहीं हो सका। कृपया इंटरनेट कनेक्शन जाँचें।'
      : 'Network error during Google Sign-In. Please check your connection and try again.';
  }

  if (code === 'auth/web-storage-unsupported') {
    return lang === 'hi'
      ? 'कृपया इस ब्राउज़र में कुकीज़ और साइट डेटा सक्षम करें ताकि Google साइन-इन काम कर सके।'
      : 'Please enable cookies and site storage in your browser so Google Sign-In can complete.';
  }

  if (err instanceof Error && err.message) {
    return err.message;
  }

  return lang === 'hi'
    ? 'Google साइन-इन सत्यापित नहीं हो सका। कृपया पुनः प्रयास करें।'
    : 'Google Sign-In verification failed. Please retry.';
}

export function savePendingGoogleRedirect(
  candidateId: CandidateId,
  storage: Pick<Storage, 'setItem'> | null = typeof window !== 'undefined' ? window.sessionStorage : null,
  now: number = Date.now(),
): void {
  if (!storage) return;
  try {
    const payload: PendingGoogleRedirect = { candidateId, createdAt: now };
    storage.setItem(PENDING_GOOGLE_REDIRECT_KEY, JSON.stringify(payload));
  } catch {
    // Ignore restricted storage environments
  }
}

export function readPendingGoogleRedirect(
  storage: Pick<Storage, 'getItem' | 'removeItem'> | null = typeof window !== 'undefined' ? window.sessionStorage : null,
  now: number = Date.now(),
): PendingGoogleRedirect | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(PENDING_GOOGLE_REDIRECT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PendingGoogleRedirect>;
    if (
      !parsed ||
      typeof parsed.candidateId !== 'string' ||
      typeof parsed.createdAt !== 'number' ||
      now - parsed.createdAt > 10 * 60 * 1000
    ) {
      storage.removeItem(PENDING_GOOGLE_REDIRECT_KEY);
      return null;
    }
    return {
      candidateId: parsed.candidateId as CandidateId,
      createdAt: parsed.createdAt,
    };
  } catch {
    return null;
  }
}

export function clearPendingGoogleRedirect(
  storage: Pick<Storage, 'removeItem'> | null = typeof window !== 'undefined' ? window.sessionStorage : null,
): void {
  if (!storage) return;
  try {
    storage.removeItem(PENDING_GOOGLE_REDIRECT_KEY);
  } catch {
    // Ignore restricted storage environments
  }
}
