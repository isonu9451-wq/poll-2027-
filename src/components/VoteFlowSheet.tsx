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
  checkUserAlreadyVoted,
  signInFirebaseWithGoogleCredential,
  signOutFirebaseSession,
  submitVerifiedVoteTransaction,
} from '../lib/janmatFirestore';
import type { CandidateStanding } from '../shared/pollMath';
import { CandidateAvatar } from './CandidateAvatar';

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (config: {
            client_id: string;
            callback: (response: { credential?: string }) => void;
            auto_select?: boolean;
          }) => void;
          renderButton: (
            parent: HTMLElement,
            options: {
              theme?: 'outline' | 'filled_blue' | 'filled_black';
              size?: 'large' | 'medium' | 'small';
              width?: number;
              text?: string;
              shape?: 'rectangular' | 'pill';
              locale?: string;
            },
          ) => void;
          disableAutoSelect?: () => void;
        };
      };
    };
  }
}

interface VerifiedGoogleUser {
  credential: string;
  googleSub: string;
  email: string;
  name: string;
}

interface VoteFlowSheetProps {
  candidate: CandidateStanding | null;
  lang: Language;
  t: Translations;
  googleClientId: string;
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
  onClose,
  onVoteSuccess,
}: VoteFlowSheetProps) {
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 'success'>(1);
  const [consentChecked, setConsentChecked] = useState(false);
  const [googleUser, setGoogleUser] = useState<VerifiedGoogleUser | null>(null);
  const [verifyingGoogle, setVerifyingGoogle] = useState(false);
  const [alreadyVoted, setAlreadyVoted] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [gisUnavailable, setGisUnavailable] = useState(false);

  const [age, setAge] = useState<number>(25);
  const [districtSearch, setDistrictSearch] = useState('');
  const [selectedDistrict, setSelectedDistrict] = useState<DistrictConfig | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [linkCopied, setLinkCopied] = useState(false);

  const gsiContainerRef = useRef<HTMLDivElement>(null);
  const wheelRef = useRef<HTMLDivElement>(null);

  // Reset modal state whenever opened for a candidate
  useEffect(() => {
    if (!candidate) return;
    setStep(1);
    setConsentChecked(false);
    setGoogleUser(null);
    setVerifyingGoogle(false);
    setAlreadyVoted(false);
    setAuthError(null);
    setAge(25);
    setDistrictSearch('');
    setSelectedDistrict(null);
    setSubmitting(false);
    setSubmitError(null);
    setLinkCopied(false);
  }, [candidate]);

  // ESC key handler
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

  const handleGoogleCredential = useCallback(async (credential: string) => {
    setVerifyingGoogle(true);
    setAuthError(null);
    setAlreadyVoted(false);

    try {
      const res = await fetch('/api/auth/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ credential }),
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
            'Unable to verify Google account. Please try again.',
        );
        return;
      }

      await signInFirebaseWithGoogleCredential(credential);
      const votedBefore = await checkUserAlreadyVoted(data.googleSub);

      setGoogleUser({
        credential,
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
      setAuthError(
        err instanceof Error
          ? err.message
          : 'Google Sign-In verification failed. Please retry.',
      );
    } finally {
      setVerifyingGoogle(false);
    }
  }, []);

  // Initialize and render official Google Identity Services button on Step 1
  useEffect(() => {
    if (!candidate || step !== 1 || !consentChecked || alreadyVoted || !googleClientId) {
      return;
    }

    let cancelled = false;
    let attempts = 0;

    const tryMountButton = () => {
      if (cancelled) return;
      const gsi = window.google?.accounts?.id;
      const host = gsiContainerRef.current;

      if (gsi && host) {
        setGisUnavailable(false);
        host.innerHTML = '';
        gsi.initialize({
          client_id: googleClientId,
          auto_select: false,
          callback: (resp) => {
            if (resp.credential) {
              void handleGoogleCredential(resp.credential);
            } else {
              setAuthError('Google Sign-In did not return a credential.');
            }
          },
        });
        const width = Math.min(340, Math.max(240, host.clientWidth || 300));
        gsi.renderButton(host, {
          theme: 'outline',
          size: 'large',
          width,
          shape: 'rectangular',
          text: 'signin_with',
          locale: lang === 'hi' ? 'hi' : 'en',
        });
        return;
      }

      attempts += 1;
      if (attempts < 15) {
        setTimeout(tryMountButton, 250);
      } else {
        setGisUnavailable(true);
      }
    };

    tryMountButton();

    return () => {
      cancelled = true;
    };
  }, [candidate, step, consentChecked, alreadyVoted, googleClientId, lang, handleGoogleCredential]);

  // Center the age snap wheel on current age when entering Step 2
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
    window.google?.accounts?.id?.disableAutoSelect?.();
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
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45"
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
        className="w-full max-w-[600px] max-h-[92dvh] bg-white rounded-t-3xl sm:rounded-2xl border border-[#E3E3E3] flex flex-col overflow-hidden shadow-xl"
      >
        {/* Top Progress + Navigation Bar */}
        <div className="px-5 pt-4 pb-3 border-b border-[#E3E3E3] shrink-0 space-y-3">
          <div className="grid grid-cols-4 gap-1.5" aria-hidden="true">
            {[1, 2, 3, 4].map((idx) => (
              <div
                key={idx}
                className={`h-1.5 rounded-full transition-colors ${
                  step === 'success'
                    ? 'bg-[#12b76a]'
                    : idx <= activeStepNumber
                      ? 'bg-[#2563eb]'
                      : 'bg-[#E3E3E3]'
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
                  className="min-w-[44px] min-h-[44px] rounded-xl bg-[#F7F7F7] hover:bg-[#EDEDED] border border-[#E3E3E3] flex items-center justify-center text-[#0D0D0D] cursor-pointer shrink-0 transition-colors"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
              )}

              <CandidateAvatar
                src={officialCandidate.photoUrl}
                name={officialCandidate.name[lang]}
                ringColor={officialCandidate.ringColor}
                sizeClass="w-10 h-10"
                priority
              />

              <div className="min-w-0">
                <p
                  id="vote-sheet-title"
                  className="text-sm font-medium text-[#0D0D0D] truncate"
                >
                  {t.voteForPrefix} {officialCandidate.name[lang]}
                </p>
                <p className="text-xs text-[#6B6B6B] truncate">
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
              className="min-w-[44px] min-h-[44px] rounded-xl bg-[#F7F7F7] hover:bg-[#EDEDED] border border-[#E3E3E3] flex items-center justify-center text-[#0D0D0D] cursor-pointer shrink-0 transition-colors"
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
                <h2 className="text-xl font-medium text-[#0D0D0D]">
                  {t.step1Title}
                </h2>
                <p className="mt-1.5 text-sm text-[#6B6B6B] leading-relaxed">
                  {t.step1Subtitle}
                </p>
              </div>

              {alreadyVoted ? (
                <div
                  role="alert"
                  className="bg-[#FFFBEB] border border-[#FCD34D] rounded-2xl p-4 space-y-3"
                >
                  <div className="flex items-start gap-2.5">
                    <AlertCircle className="w-5 h-5 text-[#D97706] shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-semibold text-[#0D0D0D]">
                        {t.alreadyVotedTitle}
                      </p>
                      <p className="mt-1 text-xs text-[#6B6B6B] leading-relaxed">
                        {t.alreadyVotedHint}
                      </p>
                      {googleUser?.email && (
                        <p className="mt-1.5 text-xs font-medium text-[#0D0D0D]">
                          {googleUser.email}
                        </p>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleUseDifferentGoogle()}
                    className="min-h-[44px] w-full px-4 rounded-xl bg-white hover:bg-[#F7F7F7] border border-[#E3E3E3] text-[#0D0D0D] text-sm font-medium cursor-pointer transition-colors"
                  >
                    {t.useDifferentGoogleBtn}
                  </button>
                </div>
              ) : (
                <>
                  <label
                    htmlFor="dpdp-consent"
                    className="min-h-[44px] flex items-start gap-3 p-3.5 rounded-2xl bg-[#F7F7F7] border border-[#E3E3E3] cursor-pointer"
                  >
                    <input
                      id="dpdp-consent"
                      type="checkbox"
                      checked={consentChecked}
                      onChange={(e) => setConsentChecked(e.target.checked)}
                      className="mt-0.5 w-5 h-5 rounded border-[#E3E3E3] accent-[#2563eb] shrink-0 cursor-pointer"
                    />
                    <span className="text-xs text-[#0D0D0D] leading-relaxed">
                      {t.consentLabel}
                    </span>
                  </label>

                  {!googleClientId ? (
                    <div className="p-4 rounded-2xl bg-[#F7F7F7] border border-[#E3E3E3] space-y-1.5">
                      <p className="text-sm font-medium text-[#0D0D0D]">
                        {t.googleUnconfiguredTitle}
                      </p>
                      <p className="text-xs text-[#6B6B6B] leading-relaxed">
                        {t.googleUnconfiguredBody}
                      </p>
                    </div>
                  ) : verifyingGoogle ? (
                    <div className="min-h-[52px] flex items-center justify-center rounded-2xl bg-[#eff4ff] text-[#2563eb] text-sm font-medium">
                      {t.verifyingGoogle}
                    </div>
                  ) : consentChecked ? (
                    <div className="space-y-2">
                      <div
                        ref={gsiContainerRef}
                        className="min-h-[48px] flex items-center justify-center"
                      />
                      {gisUnavailable && (
                        <p className="text-xs text-center text-[#6B6B6B]">
                          Google Sign-In script is loading or blocked by network/browser settings.
                        </p>
                      )}
                    </div>
                  ) : (
                    <p className="text-xs text-center text-[#6B6B6B] py-2">
                      {lang === 'hi'
                        ? 'Google साइन-इन बटन देखने के लिए ऊपर सहमति बॉक्स पर टिक करें।'
                        : 'Check the consent box above to continue with Google Sign-In.'}
                    </p>
                  )}

                  {authError && (
                    <div
                      role="alert"
                      className="p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C]"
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
                <h2 className="text-xl font-medium text-[#0D0D0D]">
                  {t.step2Title}
                </h2>
                <p className="mt-1.5 text-sm text-[#6B6B6B]">
                  {t.step2Subtitle}
                </p>
              </div>

              <div className="relative bg-[#F7F7F7] border border-[#E3E3E3] rounded-2xl overflow-hidden">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-3 top-1/2 -translate-y-1/2 h-[44px] rounded-xl bg-[#eff4ff] border border-[#2563eb]/35"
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
                            ? 'text-lg font-semibold text-[#2563eb]'
                            : 'text-base text-[#6B6B6B]'
                        }`}
                      >
                        <span>{val}</span>
                        {selected && (
                          <span className="text-xs font-medium text-[#2563eb]">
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
                className="min-h-[48px] w-full px-5 rounded-xl bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-sm font-medium cursor-pointer transition-colors"
              >
                {t.nextBtn}
              </button>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div>
                <h2 className="text-xl font-medium text-[#0D0D0D]">
                  {t.step3Title}
                </h2>
                <p className="mt-1 text-sm text-[#6B6B6B]">{t.step3Subtitle}</p>
              </div>

              <div className="relative">
                <Search className="w-4 h-4 text-[#6B6B6B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={districtSearch}
                  onChange={(e) => setDistrictSearch(e.target.value)}
                  placeholder={t.searchDistrictPlaceholder}
                  aria-label={t.searchDistrictPlaceholder}
                  className="w-full min-h-[44px] pl-10 pr-4 rounded-xl bg-[#F7F7F7] border border-[#E3E3E3] text-sm text-[#0D0D0D] placeholder:text-[#6B6B6B]"
                />
              </div>

              <div className="max-h-[300px] overflow-y-auto divide-y divide-[#E3E3E3] border border-[#E3E3E3] rounded-2xl">
                {filteredDistricts.length === 0 ? (
                  <p className="p-4 text-sm text-center text-[#6B6B6B]">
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
                            ? 'bg-[#eff4ff] text-[#2563eb]'
                            : 'bg-white hover:bg-[#F7F7F7] text-[#0D0D0D]'
                        }`}
                      >
                        <span className="text-sm font-medium">
                          {district.name[lang]}
                        </span>
                        <span className="text-xs text-[#6B6B6B] flex items-center gap-1.5 shrink-0">
                          <span>{REGION_LABELS[district.region][lang]}</span>
                          {active && <Check className="w-4 h-4 text-[#2563eb]" />}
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
                <h2 className="text-xl font-medium text-[#0D0D0D]">
                  {t.step4Title}
                </h2>
                <p className="mt-1 text-sm text-[#6B6B6B]">{t.step4Subtitle}</p>
              </div>

              <div className="bg-[#F7F7F7] border border-[#E3E3E3] rounded-2xl p-4 space-y-3.5 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[#6B6B6B]">{t.summaryCandidate}</span>
                  <span className="font-medium text-[#0D0D0D] inline-flex items-center gap-2 text-right">
                    <span
                      aria-hidden="true"
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: officialCandidate.ringColor }}
                    />
                    <span>
                      {officialCandidate.name[lang]} · {officialCandidate.party}
                    </span>
                  </span>
                </div>

                <div className="border-t border-[#E3E3E3] pt-3 flex items-center justify-between gap-3">
                  <span className="text-[#6B6B6B]">{t.summaryAge}</span>
                  <span className="font-medium text-[#0D0D0D] tabular-nums">
                    {age} {t.ageUnit}
                  </span>
                </div>

                <div className="border-t border-[#E3E3E3] pt-3 flex items-center justify-between gap-3">
                  <span className="text-[#6B6B6B]">{t.summaryDistrict}</span>
                  <span className="font-medium text-[#0D0D0D] text-right">
                    {selectedDistrict.name[lang]} ·{' '}
                    {REGION_LABELS[selectedDistrict.region][lang]}
                  </span>
                </div>
              </div>

              {submitError && (
                <div
                  role="alert"
                  className="p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C]"
                >
                  {submitError}
                </div>
              )}

              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleCastVote()}
                className="min-h-[48px] w-full px-5 rounded-xl bg-[#2563eb] hover:bg-[#1d4ed8] disabled:opacity-60 text-white text-sm font-medium cursor-pointer transition-colors"
              >
                {submitting ? t.submittingVoteBtn : t.castVoteBtn}
              </button>
            </div>
          )}

          {step === 'success' && (
            <div className="py-4 text-center space-y-4">
              <div className="w-14 h-14 mx-auto rounded-full bg-[#ECFDF3] text-[#12b76a] flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8" />
              </div>

              <div>
                <h2 className="text-2xl font-medium text-[#0D0D0D]">
                  {t.voteRecordedTitle}
                </h2>
                <p className="mt-2 text-sm text-[#6B6B6B] max-w-sm mx-auto leading-relaxed">
                  {t.voteRecordedBody}
                </p>
              </div>

              {linkCopied && (
                <div
                  role="status"
                  className="inline-block px-3.5 py-1.5 rounded-full bg-[#0D0D0D] text-white text-xs font-medium"
                >
                  {t.linkCopiedToast}
                </div>
              )}

              <div className="pt-2 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => void handleSharePoll()}
                  className="min-h-[48px] px-4 rounded-xl bg-[#F7F7F7] hover:bg-[#EDEDED] border border-[#E3E3E3] text-[#0D0D0D] text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <Share2 className="w-4 h-4" />
                  <span>{t.sharePollBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[48px] px-4 rounded-xl bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-sm font-medium cursor-pointer transition-colors"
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
