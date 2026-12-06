import { Check, RefreshCw, ShieldCheck, X } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import type { PollResponse, RankedCandidate } from '../shared/pollLogic';
import { CandidateAvatar } from './CandidateAvatar';

interface VoteModalProps {
  candidate: RankedCandidate | null;
  onClose: () => void;
  onVoteSuccess: (updatedPoll: PollResponse) => void;
}

interface ChallengeState {
  question: string;
  challengeToken: string;
}

export function VoteModal({
  candidate,
  onClose,
  onVoteSuccess,
}: VoteModalProps) {
  const [step, setStep] = useState<'mobile' | 'otp' | 'confirmed'>('mobile');
  const [mobile, setMobile] = useState('');
  const [challenge, setChallenge] = useState<ChallengeState | null>(null);
  const [challengeAnswer, setChallengeAnswer] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [otpSessionToken, setOtpSessionToken] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [maskedMobile, setMaskedMobile] = useState('');
  const [previewOtp, setPreviewOtp] = useState<string | null>(null);
  const [previewNotice, setPreviewNotice] = useState<string | null>(null);
  const [receiptCode, setReceiptCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadChallenge = useCallback(async () => {
    try {
      const res = await fetch('/api/vote/challenge');
      if (!res.ok) throw new Error('Unable to load verification challenge.');
      const data = (await res.json()) as ChallengeState;
      setChallenge(data);
      setChallengeAnswer('');
    } catch {
      setError('Could not initialize verification challenge. Please try again.');
    }
  }, []);

  useEffect(() => {
    if (!candidate) return;
    setStep('mobile');
    setMobile('');
    setChallengeAnswer('');
    setHoneypot('');
    setOtpSessionToken('');
    setOtpInput('');
    setPreviewOtp(null);
    setPreviewNotice(null);
    setReceiptCode('');
    setError(null);
    void loadChallenge();
  }, [candidate, loadChallenge]);

  useEffect(() => {
    if (!candidate) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [candidate, onClose]);

  if (!candidate) {
    return null;
  }

  const handleRequestOtp = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!challenge) {
      setError('Verification challenge not ready.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/vote/request-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mobile,
          challengeToken: challenge.challengeToken,
          challengeAnswer,
          website: honeypot,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        otpSessionToken?: string;
        mode?: 'sms' | 'preview';
        previewOtp?: string;
        notice?: string;
        maskedMobile?: string;
      };

      if (!res.ok) {
        setError(data.error || 'Unable to start verification.');
        void loadChallenge();
        return;
      }

      setOtpSessionToken(data.otpSessionToken || '');
      setMaskedMobile(data.maskedMobile || '');
      setPreviewOtp(data.mode === 'preview' ? data.previewOtp || null : null);
      setPreviewNotice(data.notice || null);
      setStep('otp');
    } catch {
      setError('Network error while requesting verification code.');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmVote = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch('/api/vote/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          otpSessionToken,
          otp: otpInput,
          candidateId: candidate.id,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        receiptCode?: string;
        poll?: PollResponse;
      };

      if (!res.ok) {
        setError(data.error || 'Verification failed.');
        return;
      }

      setReceiptCode(data.receiptCode || '');
      if (data.poll) {
        onVoteSuccess(data.poll);
      }
      setStep('confirmed');
    } catch {
      setError('Network error while recording your vote.');
    } finally {
      setLoading(false);
    }
  };

  const whatsappText = encodeURIComponent(
    `I just voted for ${candidate.name} (${candidate.partyShort}) in the Uttar Pradesh 2027 Public Choice poll ("Who Should Lead Uttar Pradesh?"). Cast your verified vote and view live results: ${window.location.origin}`,
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="vote-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B0B0D]/85 backdrop-blur-xs p-4 overflow-y-auto"
    >
      <div className="w-full max-w-md bg-[#0B0B0D] border border-[#A6A9AD]/25 rounded-lg p-6 text-[#A6A9AD]">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#A6A9AD]/15">
          <div className="flex items-center gap-3 min-w-0">
            <CandidateAvatar
              src={candidate.photoUrl}
              name={candidate.name}
              sizeClass="w-12 h-12"
            />
            <div className="min-w-0">
              <div className="text-xs font-mono uppercase tracking-wider text-[#A6A9AD]/65">
                {step === 'confirmed' ? 'Vote Recorded' : 'Verify & Cast Vote'}
              </div>
              <h2
                id="vote-modal-title"
                className="font-display text-lg font-semibold text-[#A6A9AD] truncate"
              >
                {candidate.name}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close voting dialog"
            className="w-9 h-9 rounded-md border border-[#A6A9AD]/20 flex items-center justify-center text-[#A6A9AD]/75 hover:text-[#A6A9AD] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 p-3 rounded-md border border-[#A6A9AD]/45 bg-[#A6A9AD]/10 text-xs sm:text-sm text-[#A6A9AD]"
          >
            {error}
          </div>
        )}

        {step === 'mobile' && (
          <form onSubmit={handleRequestOtp} className="mt-5 space-y-4">
            <p className="text-xs sm:text-sm text-[#A6A9AD]/75 leading-relaxed">
              One verified mobile vote is permitted per person. Your number is
              cryptographically hashed on the server solely to prevent duplicate
              submissions.
            </p>

            {/* Honeypot input for automated bot detection */}
            <div className="sr-only" aria-hidden="true">
              <label htmlFor="vote-website-field">Website</label>
              <input
                id="vote-website-field"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
              />
            </div>

            <div>
              <label
                htmlFor="voter-mobile-input"
                className="block text-xs font-mono uppercase tracking-wider text-[#A6A9AD]/75 mb-1.5"
              >
                10-Digit Mobile Number (India)
              </label>
              <input
                id="voter-mobile-input"
                type="tel"
                inputMode="numeric"
                required
                placeholder="9876543210"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-md bg-[#0B0B0D] border border-[#A6A9AD]/30 text-[#A6A9AD] placeholder:text-[#A6A9AD]/35 text-sm font-mono tabular-nums focus:border-[#A6A9AD]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="human-challenge-input"
                  className="text-xs font-mono uppercase tracking-wider text-[#A6A9AD]/75"
                >
                  Human Verification:{' '}
                  <span className="text-[#A6A9AD] font-semibold">
                    {challenge?.question || 'Loading...'}
                  </span>
                </label>
                <button
                  type="button"
                  onClick={() => void loadChallenge()}
                  aria-label="Refresh verification question"
                  className="text-xs text-[#A6A9AD]/65 hover:text-[#A6A9AD] inline-flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" aria-hidden="true" />
                  <span>New</span>
                </button>
              </div>
              <input
                id="human-challenge-input"
                type="text"
                inputMode="numeric"
                required
                placeholder="Enter sum"
                value={challengeAnswer}
                onChange={(e) => setChallengeAnswer(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-md bg-[#0B0B0D] border border-[#A6A9AD]/30 text-[#A6A9AD] placeholder:text-[#A6A9AD]/35 text-sm font-mono tabular-nums focus:border-[#A6A9AD]"
              />
            </div>

            <button
              type="submit"
              disabled={loading || !challenge}
              className="w-full min-h-[44px] px-5 py-2.5 rounded-md bg-[#A6A9AD] text-[#0B0B0D] text-sm font-semibold hover:bg-[#A6A9AD]/90 disabled:opacity-50 transition-colors cursor-pointer"
            >
              {loading ? 'Sending Verification Code...' : 'Continue to Verification'}
            </button>
          </form>
        )}

        {step === 'otp' && (
          <form onSubmit={handleConfirmVote} className="mt-5 space-y-4">
            <div className="text-xs sm:text-sm text-[#A6A9AD]/80">
              Enter the 6-digit verification code for{' '}
              <span className="font-mono text-[#A6A9AD]">{maskedMobile}</span>.
            </div>

            {previewOtp && (
              <div className="p-3.5 rounded-md border border-[#A6A9AD]/35 bg-[#A6A9AD]/[0.06] space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#A6A9AD]">
                  <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Preview Verification Mode</span>
                </div>
                <p className="text-xs text-[#A6A9AD]/75 leading-relaxed">
                  {previewNotice}
                </p>
                <div className="pt-1 text-xs font-mono text-[#A6A9AD]">
                  Verification Code:{' '}
                  <strong className="text-base tracking-widest select-all">
                    {previewOtp}
                  </strong>
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="otp-code-input"
                className="block text-xs font-mono uppercase tracking-wider text-[#A6A9AD]/75 mb-1.5"
              >
                6-Digit Verification Code
              </label>
              <input
                id="otp-code-input"
                type="text"
                inputMode="numeric"
                maxLength={6}
                required
                placeholder="123456"
                value={otpInput}
                onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ''))}
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-md bg-[#0B0B0D] border border-[#A6A9AD]/30 text-[#A6A9AD] placeholder:text-[#A6A9AD]/35 text-base font-mono tracking-widest tabular-nums focus:border-[#A6A9AD]"
              />
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setStep('mobile');
                  setError(null);
                  void loadChallenge();
                }}
                className="min-h-[44px] px-4 py-2.5 rounded-md border border-[#A6A9AD]/30 text-sm text-[#A6A9AD] hover:border-[#A6A9AD]/60 transition-colors cursor-pointer"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={loading || otpInput.length !== 6}
                className="flex-1 min-h-[44px] px-5 py-2.5 rounded-md bg-[#A6A9AD] text-[#0B0B0D] text-sm font-semibold hover:bg-[#A6A9AD]/90 disabled:opacity-50 transition-colors cursor-pointer"
              >
                {loading ? 'Recording Vote...' : `Confirm Vote for ${candidate.name}`}
              </button>
            </div>
          </form>
        )}

        {step === 'confirmed' && (
          <div className="mt-5 space-y-5">
            <div className="p-4 rounded-md border border-[#A6A9AD]/35 bg-[#A6A9AD]/[0.06] flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-[#A6A9AD] text-[#0B0B0D] flex items-center justify-center shrink-0 mt-0.5">
                <Check className="w-4 h-4" aria-hidden="true" />
              </div>
              <div>
                <h3 className="font-semibold text-sm sm:text-base text-[#A6A9AD]">
                  Vote Confirmed for {candidate.name}
                </h3>
                <p className="mt-1 text-xs sm:text-sm text-[#A6A9AD]/75">
                  Your vote has been verified and added to the live Uttar Pradesh
                  2027 public leaderboard.
                </p>
                {receiptCode && (
                  <p className="mt-2 text-xs font-mono text-[#A6A9AD] tabular-nums">
                    Receipt ID: {receiptCode}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <a
                href={`https://wa.me/?text=${whatsappText}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 min-h-[44px] px-4 py-2.5 rounded-md border border-[#A6A9AD]/45 text-center text-sm font-medium text-[#A6A9AD] hover:bg-[#A6A9AD]/10 transition-colors flex items-center justify-center"
              >
                Share on WhatsApp
              </a>
              <button
                type="button"
                onClick={onClose}
                className="flex-1 min-h-[44px] px-4 py-2.5 rounded-md bg-[#A6A9AD] text-[#0B0B0D] text-sm font-semibold hover:bg-[#A6A9AD]/90 transition-colors cursor-pointer"
              >
                View Live Results
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
