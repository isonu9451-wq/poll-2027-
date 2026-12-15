import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Search,
  Share2,
  X,
} from 'lucide-react';
import {
  CANDIDATE_BY_ID,
  type CandidateId,
  type Language,
} from '../config/candidates';
import { REGION_LABELS, UP_DISTRICTS, type DistrictConfig } from '../config/districts';
import type { Translations } from '../config/i18n';
import {
  clearPendingGoogleRedirect,
  formatGoogleAuthError,
  getFirebaseErrorCode,
  isEmbeddedWebViewUserAgent,
  savePendingGoogleRedirect,
  shouldFallbackToRedirect,
} from '../lib/googleSignInFlow';
import {
  checkUserAlreadyVoted,
  signInWithGooglePopup,
  signOutFirebaseSession,
  startGoogleRedirectSignIn,
  submitVerifiedVoteTransaction,
  type GoogleAuthTokens,
} from '../lib/janmatFirestore';
import type { CandidateStanding } from '../shared/pollMath';
import { CandidateAvatar } from './CandidateAvatar';

interface VerifiedGoogleUser {
  credential?: string;
  firebaseIdToken: string;
  googleSub: string;
  email: string;
  name: string;
}

interface VoteFlowSheetProps {
  candidate: CandidateStanding | null;
  lang: Language;
  t: Translations;
  googleClientId: string;
  initialRedirectAuth?: GoogleAuthTokens | null;
  initialRedirectError?: string | null;
  onConsumeInitialRedirect?: () => void;
  onClose: () => void;
  onVoteSuccess: (candidateId: CandidateId) => void;
}

const AGES = Array.from({ length: 82 }, (_, i) => i + 18); // 18..99
const WHEEL_ITEM_HEIGHT = 44;

export function VoteFlowSheet({
  candidate,
  lang,
  t,
  googleClientId,
  initialRedirectAuth,
  initialRedirectError,
  onConsumeInitialRedirect,
  onClose,
  onVoteSuccess,
}: VoteFlowSheetProps) {
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 'success'>(1);
  const [consentChecked, setConsentChecked] = useState(false);
  const [googleUser, setGoogleUser] = useState<VerifiedGoogleUser | null>(null);
  const [verifyingGoogle, setVerifyingGoogle] = useState(false);
  const [alreadyVoted, setAlreadyVoted] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [age, setAge] = useState<number>(25);
  const [districtSearch, setDistrictSearch] = useState('');
  const [selectedDistrict, setSelectedDistrict] = useState<DistrictConfig | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [linkCopied, setLinkCopied] = useState(false);

  const wheelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!candidate) return;
    setStep(1);
    setConsentChecked(Boolean(initialRedirectAuth || initialRedirectError));
    setGoogleUser(null);
    setVerifyingGoogle(false);
    setAlreadyVoted(false);
    setAuthError(initialRedirectError ?? null);
    setAge(25);
    setDistrictSearch('');
    setSelectedDistrict(null);
    setSubmitting(false);
    setSubmitError(null);
    setLinkCopied(false);
  }, [candidate, initialRedirectAuth, initialRedirectError]);

  useEffect(() => {
    if (!candidate) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting && !verifyingGoogle) {
        onClose();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [candidate, submitting, verifyingGoogle, onClose]);

  const verifyServerGoogleSession = useCallback(
    async (tokens: GoogleAuthTokens) => {
      setVerifyingGoogle(true);
      setAuthError(null);
      setAlreadyVoted(false);

      try {
        const res = await fetch('/api/auth/google', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            credential: tokens.googleIdToken,
            firebaseIdToken: tokens.firebaseIdToken,
          }),
        });
        const data = (await res.json()) as {
          ok?: boolean;
          googleSub?: string;
          email?: string;
          name?: string;
          error?: string;
        };

        if (!res.ok || !data.ok || !data.googleSub || !data.email) {
          setAuthError(
            data.error ||
              (lang === 'hi'
                ? 'Google खाते की पुष्टि नहीं हो सकी। कृपया फिर से प्रयास करें।'
                : 'Unable to verify Google account. Please try again.'),
          );
          return;
        }

        const votedBefore = await checkUserAlreadyVoted(data.googleSub);

        setGoogleUser({
          credential: tokens.googleIdToken,
          firebaseIdToken: tokens.firebaseIdToken,
          googleSub: data.googleSub,
          email: data.email,
          name: data.name || data.email,
        });

        if (votedBefore) {
          setAlreadyVoted(true);
          return;
        }

        setStep(2);
      } catch (err) {
        setAuthError(formatGoogleAuthError(err, lang));
      } finally {
        setVerifyingGoogle(false);
      }
    },
    [lang],
  );

  useEffect(() => {
    if (!candidate || !initialRedirectAuth) return;
    const tokens = initialRedirectAuth;
    onConsumeInitialRedirect?.();
    void verifyServerGoogleSession(tokens);
  }, [candidate, initialRedirectAuth, onConsumeInitialRedirect, verifyServerGoogleSession]);

  const handleGoogleSignInClick = () => {
    if (!candidate || !consentChecked || verifyingGoogle) return;

    if (isEmbeddedWebViewUserAgent()) {
      setAuthError(
        lang === 'hi'
          ? 'इन-ऐप ब्राउज़र में Google साइन-इन समर्थित नहीं है। कृपया इस पेज को Chrome या Safari में खोलें।'
          : 'Google Sign-In cannot run inside an in-app browser. Please open this page in Chrome or Safari.',
      );
      return;
    }

    setAuthError(null);
    setAlreadyVoted(false);

    // Invoke Firebase popup sign-in synchronously inside the click handler so
    // mobile browsers (iPhone Safari and Android Chrome) retain user activation.
    const popupPromise = signInWithGooglePopup();
    setVerifyingGoogle(true);

    void popupPromise
      .then(async (tokens) => {
        clearPendingGoogleRedirect();
        await verifyServerGoogleSession(tokens);
      })
      .catch(async (err: unknown) => {
        const code = getFirebaseErrorCode(err);
        if (shouldFallbackToRedirect(code) && candidate) {
          try {
            savePendingGoogleRedirect(candidate.id);
            await startGoogleRedirectSignIn();
            return;
          } catch (redirectErr) {
            clearPendingGoogleRedirect();
            setAuthError(formatGoogleAuthError(redirectErr, lang));
            setVerifyingGoogle(false);
            return;
          }
        }
        setAuthError(formatGoogleAuthError(err, lang));
        setVerifyingGoogle(false);
      });
  };

  useEffect(() => {
    if (step === 2 && wheelRef.current) {
      const index = Math.max(0, age - 18);
      wheelRef.current.scrollTop = index * WHEEL_ITEM_HEIGHT;
    }
  }, [step]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleWheelScroll = () => {
    if (!wheelRef.current) return;
    const idx = Math.round(wheelRef.current.scrollTop / WHEEL_ITEM_HEIGHT);
    const clamped = Math.max(0, Math.min(AGES.length - 1, idx));
    const nextAge = AGES[clamped];
    if (nextAge !== age) {
      setAge(nextAge);
    }
  };

  const selectAgeValue = (val: number) => {
    setAge(val);
    if (wheelRef.current) {
      wheelRef.current.scrollTo({
        top: (val - 18) * WHEEL_ITEM_HEIGHT,
        behavior: 'smooth',
      });
    }
  };

  const handleUseDifferentGoogle = async () => {
    clearPendingGoogleRedirect();
    await signOutFirebaseSession();
    setGoogleUser(null);
    setAlreadyVoted(false);
    setAuthError(null);
  };

  const filteredDistricts = useMemo(() => {
    const q = districtSearch.trim().toLowerCase();
    const list = [...UP_DISTRICTS].sort((a, b) =>
      a.name[lang].localeCompare(b.name[lang], lang === 'hi' ? 'hi-IN' : 'en-IN'),
    );
    if (!q) return list;
    return list.filter(
      (d) =>
        d.name.en.toLowerCase().includes(q) ||
        d.name.hi.toLowerCase().includes(q) ||
        d.region.toLowerCase().includes(q) ||
        REGION_LABELS[d.region].hi.toLowerCase().includes(q),
    );
  }, [districtSearch, lang]);

  const handleCastVote = async () => {
    if (!candidate || !googleUser || !selectedDistrict || submitting) return;
    setSubmitting(true);
    setSubmitError(null);

    try {
      const res = await fetch('/api/vote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          credential: googleUser.credential,
          firebaseIdToken: googleUser.firebaseIdToken,
          candidateId: candidate.id,
          age,
          districtSlug: selectedDistrict.slug,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        voteProofId?: string;
        googleSub?: string;
        candidateId?: CandidateId;
        age?: number;
        districtSlug?: string;
        region?: DistrictConfig['region'];
        error?: string;
      };

      if (
        !res.ok ||
        !data.ok ||
        !data.voteProofId ||
        !data.googleSub ||
        !data.candidateId ||
        !data.age ||
        !data.districtSlug ||
        !data.region
      ) {
        setSubmitError(
          data.error || 'Could not validate your vote. Please try again.',
        );
        return;
      }

      await submitVerifiedVoteTransaction({
        googleSub: data.googleSub,
        candidateId: data.candidateId,
        age: data.age,
        districtSlug: data.districtSlug,
        region: data.region,
        voteProofId: data.voteProofId,
      });

      onVoteSuccess(data.candidateId);
      setStep('success');
    } catch (err) {
      if (err instanceof Error && err.message === 'ALREADY_VOTED') {
        setAlreadyVoted(true);
        setStep(1);
        return;
      }
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Unable to record your vote right now. Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSharePoll = async () => {
    const shareUrl = typeof window !== 'undefined' ? window.location.origin : '';
    const shareTitle = `${t.brandName} · ${t.brandSubtitle}`;
    const shareText =
      lang === 'hi'
        ? 'उत्तर प्रदेश का नेतृत्व कौन करे? जनमत यूपी 2027 में अपना सत्यापित मत दें।'
        : 'Who should lead Uttar Pradesh? Cast your Google-verified vote on Janmat UP 2027.';

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: shareTitle, text: shareText, url: shareUrl });
        return;
      } catch {
        // Fall back to clipboard if share dismissed or unsupported
      }
    }

    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(shareUrl);
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 2600);
    }
  };

  if (!candidate) return null;

  const activeStepNumber = step === 'success' ? 4 : step;
  const officialCandidate = CANDIDATE_BY_ID[candidate.id];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#292B25]/55"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting && !verifyingGoogle) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="vote-sheet-title"
        className="w-full max-w-[600px] max-h-[92dvh] bg-[#EFEBE2] rounded-t-xl sm:rounded-sm border border-[#B49A70]/60 flex flex-col overflow-hidden shadow-xl"
      >
        {/* Top Progress + Navigation Bar */}
        <div className="px-5 pt-4 pb-3 border-b border-[#CFC8BA] shrink-0 space-y-3">
          <div className="grid grid-cols-4 gap-1.5" aria-hidden="true">
            {[1, 2, 3, 4].map((idx) => (
              <div
                key={idx}
                className={`h-1 transition-colors duration-200 ${
                  step === 'success'
                    ? 'bg-[#596B50]'
                    : idx <= activeStepNumber
                      ? 'bg-[#B49A70]'
                      : 'bg-[#D9D3C7]'
                }`}
              />
            ))}
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              {typeof step === 'number' && step > 1 && (
                <button
                  type="button"
                  aria-label={t.backBtn}
                  onClick={() => setStep((step - 1) as 1 | 2 | 3)}
                  disabled={submitting}
                  className="min-w-[44px] min-h-[44px] rounded-sm bg-[#E9E4D9] hover:bg-[#D9D3C7] border border-[#C6BFAE] flex items-center justify-center text-[#292B25] cursor-pointer shrink-0 transition-colors"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
              )}

              <CandidateAvatar
                src={officialCandidate.photoUrl}
                name={officialCandidate.name[lang]}
                sizeClass="w-10 h-10"
                priority
              />

              <div className="min-w-0">
                <p
                  id="vote-sheet-title"
                  className="font-editorial text-lg font-medium text-[#292B25] truncate"
                >
                  {t.voteForPrefix} {officialCandidate.name[lang]}
                </p>
                <p className="text-[11px] uppercase tracking-[0.14em] text-[#596B50] truncate">
                  {step === 'success'
                    ? t.voteRecordedTitle
                    : `${t.stepOfPrefix} ${step} / 4`}
                </p>
              </div>
            </div>

            <button
              type="button"
              aria-label={t.closeBtn}
              onClick={onClose}
              disabled={submitting || verifyingGoogle}
              className="min-w-[44px] min-h-[44px] rounded-sm bg-[#E9E4D9] hover:bg-[#D9D3C7] border border-[#C6BFAE] flex items-center justify-center text-[#292B25] cursor-pointer shrink-0 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Step Body */}
        <div className="px-5 py-5 overflow-y-auto flex-1">
          {step === 1 && (
            <div className="space-y-5">
              <div>
                <h2 className="font-editorial text-2xl font-medium text-[#292B25]">
                  {t.step1Title}
                </h2>
                <p className="mt-1.5 text-sm text-[#54564D] leading-relaxed">
                  {t.step1Subtitle}
                </p>
              </div>

              {alreadyVoted ? (
                <div
                  role="alert"
                  className="bg-[#E9E4D9] border border-[#B49A70] rounded-sm p-4 space-y-3"
                >
                  <div className="flex items-start gap-2.5">
                    <AlertCircle className="w-5 h-5 text-[#7F663C] shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-semibold text-[#292B25]">
                        {t.alreadyVotedTitle}
                      </p>
                      <p className="mt-1 text-xs text-[#54564D] leading-relaxed">
                        {t.alreadyVotedHint}
                      </p>
                      {googleUser?.email && (
                        <p className="mt-1.5 text-xs font-medium text-[#292B25]">
                          {googleUser.email}
                        </p>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleUseDifferentGoogle()}
                    className="min-h-[44px] w-full px-4 rounded-sm bg-[#EFEBE2] hover:bg-[#D9D3C7] border border-[#C6BFAE] text-[#292B25] text-xs font-medium uppercase tracking-[0.12em] cursor-pointer transition-colors"
                  >
                    {t.useDifferentGoogleBtn}
                  </button>
                </div>
              ) : (
                <>
                  <label
                    htmlFor="dpdp-consent"
                    className="min-h-[44px] flex items-start gap-3 p-3.5 rounded-sm bg-[#E9E4D9] border border-[#CFC8BA] cursor-pointer"
                  >
                    <input
                      id="dpdp-consent"
                      type="checkbox"
                      checked={consentChecked}
                      onChange={(e) => setConsentChecked(e.target.checked)}
                      className="mt-0.5 w-5 h-5 rounded-sm border-[#C6BFAE] accent-[#596B50] shrink-0 cursor-pointer"
                    />
                    <span className="text-xs text-[#292B25] leading-relaxed">
                      {t.consentLabel}
                    </span>
                  </label>

                  {!googleClientId ? (
                    <div className="p-4 rounded-sm bg-[#E9E4D9] border border-[#CFC8BA] space-y-1.5">
                      <p className="text-sm font-medium text-[#292B25]">
                        {t.googleUnconfiguredTitle}
                      </p>
                      <p className="text-xs text-[#54564D] leading-relaxed">
                        {t.googleUnconfiguredBody}
                      </p>
                    </div>
                  ) : verifyingGoogle ? (
                    <div className="min-h-[52px] flex items-center justify-center rounded-sm bg-[#E9E4D9] border border-[#596B50]/40 text-[#596B50] text-sm font-medium">
                      {t.verifyingGoogle}
                    </div>
                  ) : consentChecked ? (
                    <button
                      type="button"
                      onClick={handleGoogleSignInClick}
                      className="min-h-[48px] w-full px-5 rounded-sm bg-[#EFEBE2] hover:bg-[#E9E4D9] text-[#292B25] border border-[#C6BFAE] hover:border-[#292B25] text-sm font-medium inline-flex items-center justify-center gap-3 cursor-pointer transition-colors"
                    >
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 24 24"
                        className="w-5 h-5 shrink-0"
                      >
                        <path
                          fill="#4285F4"
                          d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.44a5.5 5.5 0 0 1-2.39 3.61v3h3.87c2.26-2.08 3.57-5.15 3.57-8.64Z"
                        />
                        <path
                          fill="#34A853"
                          d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.1A12 12 0 0 0 12 24Z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M5.28 14.29A7.18 7.18 0 0 1 4.9 12c0-.79.14-1.56.38-2.29V6.61H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.39l4-3.1Z"
                        />
                        <path
                          fill="#EA4335"
                          d="M12 4.76c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.94 1.19 15.23 0 12 0A12 12 0 0 0 1.28 6.61l4 3.1c.95-2.84 3.6-4.95 6.72-4.95Z"
                        />
                      </svg>
                      <span>
                        {lang === 'hi'
                          ? 'Google से जारी रखें'
                          : 'Continue with Google'}
                      </span>
                    </button>
                  ) : (
                    <p className="text-xs text-center text-[#54564D] py-2">
                      {lang === 'hi'
                        ? 'Google साइन-इन बटन देखने के लिए ऊपर सहमति बॉक्स पर टिक करें।'
                        : 'Check the consent box above to continue with Google Sign-In.'}
                    </p>
                  )}

                  {authError && (
                    <div
                      role="alert"
                      className="p-3.5 rounded-sm bg-[#E9E4D9] border border-[#9A3412]/40 text-xs text-[#9A3412]"
                    >
                      {authError}
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <div>
                <h2 className="font-editorial text-2xl font-medium text-[#292B25]">
                  {t.step2Title}
                </h2>
                <p className="mt-1.5 text-sm text-[#54564D]">
                  {t.step2Subtitle}
                </p>
              </div>

              <div className="relative bg-[#E9E4D9] border border-[#CFC8BA] rounded-sm overflow-hidden">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-3 top-1/2 -translate-y-1/2 h-[44px] rounded-sm bg-[#D9D3C7]/75 border border-[#B49A70]"
                />
                <div
                  ref={wheelRef}
                  onScroll={handleWheelScroll}
                  role="listbox"
                  aria-label={t.step2Title}
                  className="age-wheel-scroll relative h-[220px] overflow-y-auto snap-y snap-mandatory"
                >
                  <div className="h-[88px]" aria-hidden="true" />
                  {AGES.map((val) => {
                    const selected = val === age;
                    return (
                      <button
                        key={val}
                        type="button"
                        role="option"
                        aria-selected={selected}
                        onClick={() => selectAgeValue(val)}
                        className={`w-full h-[44px] snap-center flex items-center justify-center gap-1.5 tabular-nums cursor-pointer transition-colors ${
                          selected
                            ? 'text-lg font-semibold text-[#292B25]'
                            : 'text-base text-[#54564D]'
                        }`}
                      >
                        <span>{val}</span>
                        {selected && (
                          <span className="text-xs font-medium text-[#596B50]">
                            {t.ageUnit}
                          </span>
                        )}
                      </button>
                    );
                  })}
                  <div className="h-[88px]" aria-hidden="true" />
                </div>
              </div>

              <button
                type="button"
                onClick={() => setStep(3)}
                className="min-h-[48px] w-full px-5 rounded-sm bg-[#292B25] hover:bg-[#1B1D19] text-[#E9E4D9] border border-[#292B25] hover:border-[#B49A70] text-xs font-medium uppercase tracking-[0.16em] cursor-pointer transition-all"
              >
                {t.nextBtn}
              </button>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div>
                <h2 className="font-editorial text-2xl font-medium text-[#292B25]">
                  {t.step3Title}
                </h2>
                <p className="mt-1 text-sm text-[#54564D]">{t.step3Subtitle}</p>
              </div>

              <div className="relative">
                <Search className="w-4 h-4 text-[#54564D] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={districtSearch}
                  onChange={(e) => setDistrictSearch(e.target.value)}
                  placeholder={t.searchDistrictPlaceholder}
                  aria-label={t.searchDistrictPlaceholder}
                  className="w-full min-h-[44px] pl-10 pr-4 rounded-sm bg-[#E9E4D9] border border-[#C6BFAE] text-sm text-[#292B25] placeholder:text-[#54564D]"
                />
              </div>

              <div className="max-h-[300px] overflow-y-auto divide-y divide-[#D9D3C7] border border-[#CFC8BA] rounded-sm bg-[#E9E4D9]">
                {filteredDistricts.length === 0 ? (
                  <p className="p-4 text-sm text-center text-[#54564D]">
                    {t.noDistrictsFound}
                  </p>
                ) : (
                  filteredDistricts.map((district) => {
                    const active = selectedDistrict?.slug === district.slug;
                    return (
                      <button
                        key={district.slug}
                        type="button"
                        onClick={() => {
                          setSelectedDistrict(district);
                          setStep(4);
                        }}
                        className={`w-full min-h-[48px] px-4 py-2.5 flex items-center justify-between gap-3 text-left cursor-pointer transition-colors ${
                          active
                            ? 'bg-[#D9D3C7] text-[#292B25]'
                            : 'hover:bg-[#EFEBE2] text-[#292B25]'
                        }`}
                      >
                        <span className="text-sm font-medium">
                          {district.name[lang]}
                        </span>
                        <span className="text-xs text-[#54564D] flex items-center gap-1.5 shrink-0">
                          <span>{REGION_LABELS[district.region][lang]}</span>
                          {active && <Check className="w-4 h-4 text-[#596B50]" />}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {step === 4 && selectedDistrict && (
            <div className="space-y-5">
              <div>
                <h2 className="font-editorial text-2xl font-medium text-[#292B25]">
                  {t.step4Title}
                </h2>
                <p className="mt-1 text-sm text-[#54564D]">{t.step4Subtitle}</p>
              </div>

              <div className="bg-[#E9E4D9] border border-[#CFC8BA] rounded-sm p-4 space-y-3.5 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[#54564D]">{t.summaryCandidate}</span>
                  <span className="font-medium text-[#292B25] text-right">
                    {officialCandidate.name[lang]} · {officialCandidate.partyShort}
                  </span>
                </div>

                <div className="border-t border-[#D9D3C7] pt-3 flex items-center justify-between gap-3">
                  <span className="text-[#54564D]">{t.summaryAge}</span>
                  <span className="font-medium text-[#292B25] tabular-nums">
                    {age} {t.ageUnit}
                  </span>
                </div>

                <div className="border-t border-[#D9D3C7] pt-3 flex items-center justify-between gap-3">
                  <span className="text-[#54564D]">{t.summaryDistrict}</span>
                  <span className="font-medium text-[#292B25] text-right">
                    {selectedDistrict.name[lang]} ·{' '}
                    {REGION_LABELS[selectedDistrict.region][lang]}
                  </span>
                </div>
              </div>

              {submitError && (
                <div
                  role="alert"
                  className="p-3.5 rounded-sm bg-[#E9E4D9] border border-[#9A3412]/40 text-xs text-[#9A3412]"
                >
                  {submitError}
                </div>
              )}

              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleCastVote()}
                className="min-h-[48px] w-full px-5 rounded-sm bg-[#292B25] hover:bg-[#1B1D19] disabled:opacity-60 text-[#E9E4D9] border border-[#292B25] hover:border-[#B49A70] text-xs font-medium uppercase tracking-[0.16em] cursor-pointer transition-all"
              >
                {submitting ? t.submittingVoteBtn : t.castVoteBtn}
              </button>
            </div>
          )}

          {step === 'success' && (
            <div className="py-4 text-center space-y-4">
              <div className="w-14 h-14 mx-auto rounded-full bg-[#E9E4D9] border border-[#596B50] text-[#596B50] flex items-center justify-center">
                <CheckCircle2 className="w-7 h-7" />
              </div>

              <div>
                <h2 className="font-editorial text-2xl font-medium text-[#292B25]">
                  {t.voteRecordedTitle}
                </h2>
                <p className="mt-2 text-sm text-[#54564D] max-w-sm mx-auto leading-relaxed">
                  {t.voteRecordedBody}
                </p>
              </div>

              {linkCopied && (
                <div
                  role="status"
                  className="inline-block px-3.5 py-1.5 rounded-sm bg-[#292B25] text-[#E9E4D9] text-xs font-medium"
                >
                  {t.linkCopiedToast}
                </div>
              )}

              <div className="pt-2 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => void handleSharePoll()}
                  className="min-h-[48px] px-4 rounded-sm bg-[#E9E4D9] hover:bg-[#D9D3C7] border border-[#C6BFAE] text-[#292B25] text-xs font-medium uppercase tracking-[0.12em] inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <Share2 className="w-4 h-4" />
                  <span>{t.sharePollBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[48px] px-4 rounded-sm bg-[#292B25] hover:bg-[#1B1D19] text-[#E9E4D9] border border-[#292B25] text-xs font-medium uppercase tracking-[0.14em] cursor-pointer transition-colors"
                >
                  {t.doneBtn}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
