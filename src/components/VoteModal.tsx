import { AlertTriangle, Check, Mail, Smartphone, X } from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useState, type FormEvent } from 'react';
import {
  fetchOtpProviderStatus,
  requestVoteOtp,
  verifyVoteOtpAndSubmit,
  VoteUserError,
  type OtpStatusResponse,
} from '../lib/pollFirestore';
import {
  DEFAULT_POLL_ID,
  normalizeEmailAddress,
  normalizeIndianMobile,
  type RankedCandidate,
  type VoterContactType,
} from '../shared/pollLogic';
import { CandidateAvatar } from './CandidateAvatar';

interface VoteModalProps {
  candidate: RankedCandidate | null;
  pollId?: string;
  onClose: () => void;
}

type ModalStep = 'contact' | 'otp' | 'confirmed';

export function VoteModal({
  candidate,
  pollId = DEFAULT_POLL_ID,
  onClose,
}: VoteModalProps) {
  const [step, setStep] = useState<ModalStep>('contact');
  const [contactType, setContactType] = useState<VoterContactType>('mobile');
  const [contactInput, setContactInput] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [challengeId, setChallengeId] = useState('');
  const [maskedContact, setMaskedContact] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);
  const [otpStatus, setOtpStatus] = useState<OtpStatusResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!candidate) return;
    setStep('contact');
    setContactType('mobile');
    setContactInput('');
    setOtpCode('');
    setChallengeId('');
    setMaskedContact('');
    setResendCooldown(0);
    setError(null);

    let active = true;
    fetchOtpProviderStatus()
      .then((status) => {
        if (active) setOtpStatus(status);
      })
      .catch(() => {
        if (active) setOtpStatus(null);
      });
    return () => {
      active = false;
    };
  }, [candidate]);

  useEffect(() => {
    if (!candidate) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [candidate, onClose]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setTimeout(() => {
      setResendCooldown((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [resendCooldown]);

  // WebOTP automatic SMS autofill support where the browser exposes OTPCredential
  useEffect(() => {
    if (
      !candidate ||
      step !== 'otp' ||
      contactType !== 'mobile' ||
      typeof window === 'undefined' ||
      !('OTPCredential' in window) ||
      !navigator.credentials?.get
    ) {
      return;
    }

    const controller = new AbortController();
    const requestCredential = navigator.credentials.get as (options: {
      otp: { transport: string[] };
      signal: AbortSignal;
    }) => Promise<{ code?: string } | null>;

    requestCredential({
      otp: { transport: ['sms'] },
      signal: controller.signal,
    })
      .then((cred) => {
        if (cred?.code) {
          const digits = cred.code.replace(/\D/g, '').slice(0, 6);
          if (digits.length === 6) {
            setOtpCode(digits);
          }
        }
      })
      .catch(() => {
        // Silently ignore abort or unsupported browser prompt dismissal.
      });

    return () => {
      controller.abort();
    };
  }, [candidate, step, contactType]);

  if (!candidate) {
    return null;
  }

  const candidateDocId = candidate.docId || String(candidate.id);
  const selectedChannelConfigured =
    otpStatus === null
      ? true
      : contactType === 'mobile'
        ? otpStatus.smsConfigured
        : otpStatus.emailConfigured;

  const handleRequestOtp = async (e?: FormEvent) => {
    if (e) e.preventDefault();
    setError(null);

    if (contactType === 'mobile' && !normalizeIndianMobile(contactInput)) {
      setError(
        'Enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.',
      );
      return;
    }
    if (contactType === 'email' && !normalizeEmailAddress(contactInput)) {
      setError('Enter a valid email address.');
      return;
    }

    setLoading(true);
    try {
      const res = await requestVoteOtp({
        contactType,
        contactInput,
        candidateId: candidateDocId,
        candidateName: candidate.name,
        pollId,
      });
      setChallengeId(res.challengeId);
      setMaskedContact(res.maskedContact);
      setOtpCode('');
      setResendCooldown(30);
      setStep('otp');
    } catch (err) {
      if (err instanceof VoteUserError) {
        setError(err.message);
      } else {
        setError('Unable to dispatch verification OTP. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyAndSubmitVote = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanedOtp = otpCode.replace(/\D/g, '');
    if (cleanedOtp.length !== 6) {
      setError('Enter the 6-digit verification OTP sent to your contact.');
      return;
    }

    setLoading(true);
    try {
      await verifyVoteOtpAndSubmit({
        challengeId,
        otpCode: cleanedOtp,
        contactType,
        contactInput,
        candidateId: candidateDocId,
        candidateName: candidate.name,
        pollId,
      });
      setStep('confirmed');
    } catch (err) {
      if (err instanceof VoteUserError) {
        setError(err.message);
      } else {
        setError('Unable to verify OTP or record your vote. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const whatsappText = encodeURIComponent(
    `I just voted for ${candidate.name} (${candidate.partyShort}) in the Uttar Pradesh 2027 Public Choice opinion poll ("Who Should Lead Uttar Pradesh?"). Participate and view live standings: ${window.location.origin}`,
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="vote-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#25445A]/85 backdrop-blur-xs p-4 overflow-y-auto"
    >
      <div className="w-full max-w-md bg-[#25445A] border border-[#D5A66D]/40 rounded-lg p-6 text-[#D5A66D]">
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#D5A66D]/25">
          <div className="flex items-center gap-3 min-w-0">
            <CandidateAvatar
              src={candidate.photoUrl}
              name={candidate.name}
              sizeClass="w-12 h-12"
            />
            <div className="min-w-0">
              <div className="text-xs font-mono uppercase tracking-wider text-[#D5A66D]/85">
                {step === 'confirmed'
                  ? 'Vote Confirmed'
                  : step === 'otp'
                    ? 'OTP Verification'
                    : 'Verify & Cast Vote'}
              </div>
              <h2
                id="vote-modal-title"
                className="font-display text-lg font-semibold text-[#D5A66D] truncate"
              >
                {candidate.name}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close voting dialog"
            className="w-9 h-9 rounded-md border border-[#D5A66D]/35 flex items-center justify-center text-[#D5A66D]/85 hover:text-[#D5A66D] hover:border-[#D5A66D] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Error Popup / Alert Banner */}
        {error && (
          <div
            role="alert"
            data-testid="vote-error-alert"
            className="mt-4 p-3.5 rounded-md border border-[#D5A66D]/60 bg-[#D5A66D]/15 flex items-start gap-2.5 text-xs sm:text-sm text-[#D5A66D]"
          >
            <AlertTriangle
              className="w-4 h-4 shrink-0 mt-0.5 text-[#D5A66D]"
              aria-hidden="true"
            />
            <div className="flex-1 leading-relaxed">{error}</div>
          </div>
        )}

        {/* Step 1: Enter Mobile Number or Email Address */}
        {step === 'contact' && (
          <form onSubmit={handleRequestOtp} className="mt-5 space-y-4">
            <p className="text-xs sm:text-sm text-[#D5A66D]/90 leading-relaxed">
              Verify once with an OTP sent to your mobile number or email address
              to submit your vote for{' '}
              <span className="text-[#D5A66D] font-semibold">{candidate.name}</span>.
              One vote per verified contact per poll.
            </p>

            {/* Channel Toggle */}
            <div
              role="group"
              aria-label="Verification method"
              className="grid grid-cols-2 gap-1.5 p-1 rounded-md border border-[#D5A66D]/35 bg-[#D5A66D]/[0.06]"
            >
              <button
                type="button"
                onClick={() => {
                  setContactType('mobile');
                  setContactInput('');
                  setError(null);
                }}
                className={`min-h-[40px] px-3 py-1.5 rounded text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                  contactType === 'mobile'
                    ? 'bg-[#D5A66D] text-[#25445A] font-semibold'
                    : 'text-[#D5A66D]/85 hover:text-[#D5A66D]'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Mobile Number</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setContactType('email');
                  setContactInput('');
                  setError(null);
                }}
                className={`min-h-[40px] px-3 py-1.5 rounded text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                  contactType === 'email'
                    ? 'bg-[#D5A66D] text-[#25445A] font-semibold'
                    : 'text-[#D5A66D]/85 hover:text-[#D5A66D]'
                }`}
              >
                <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Email Address</span>
              </button>
            </div>

            {!selectedChannelConfigured && (
              <div
                data-testid="otp-unconfigured-notice"
                className="p-3 rounded-md border border-[#D5A66D]/40 bg-[#D5A66D]/[0.08] text-xs text-[#D5A66D]/90 leading-relaxed"
              >
                {contactType === 'mobile'
                  ? 'SMS OTP provider is not configured on the server yet. Live mobile verification requires Twilio, MSG91, Fast2SMS, or SMS webhook credentials.'
                  : 'Email OTP provider is not configured on the server yet. Live email verification requires Resend, SendGrid, or Email webhook credentials.'}
              </div>
            )}

            {contactType === 'mobile' ? (
              <div>
                <label
                  htmlFor="voter-contact-input"
                  className="block text-xs font-mono uppercase tracking-wider text-[#D5A66D]/90 mb-1.5"
                >
                  10-Digit Indian Mobile Number
                </label>
                <input
                  id="voter-contact-input"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  required
                  autoFocus
                  placeholder="9876543210"
                  value={contactInput}
                  onChange={(e) => setContactInput(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-md bg-[#25445A] border border-[#D5A66D]/45 text-[#D5A66D] placeholder:text-[#D5A66D]/55 text-sm font-mono tabular-nums focus:border-[#D5A66D]"
                />
              </div>
            ) : (
              <div>
                <label
                  htmlFor="voter-contact-input"
                  className="block text-xs font-mono uppercase tracking-wider text-[#D5A66D]/90 mb-1.5"
                >
                  Email Address
                </label>
                <input
                  id="voter-contact-input"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  required
                  autoFocus
                  placeholder="you@example.com"
                  value={contactInput}
                  onChange={(e) => setContactInput(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-md bg-[#25445A] border border-[#D5A66D]/45 text-[#D5A66D] placeholder:text-[#D5A66D]/55 text-sm focus:border-[#D5A66D]"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[44px] px-5 py-2.5 rounded-md bg-[#D5A66D] text-[#25445A] text-sm font-semibold hover:bg-[#D5A66D]/90 disabled:opacity-50 transition-colors cursor-pointer"
            >
              {loading ? 'Sending Verification OTP...' : 'Send Verification OTP'}
            </button>
          </form>
        )}

        {/* Step 2: Enter 6-Digit Verification OTP */}
        {step === 'otp' && (
          <form onSubmit={handleVerifyAndSubmitVote} className="mt-5 space-y-4">
            <p className="text-xs sm:text-sm text-[#D5A66D]/90 leading-relaxed">
              Enter the 6-digit verification OTP sent to{' '}
              <span className="font-mono text-[#D5A66D] font-semibold">
                {maskedContact}
              </span>
              . Your vote will be recorded only after OTP verification succeeds.
            </p>

            <div>
              <label
                htmlFor="voter-otp-input"
                className="block text-xs font-mono uppercase tracking-wider text-[#D5A66D]/90 mb-1.5"
              >
                6-Digit Verification OTP
              </label>
              <input
                id="voter-otp-input"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                maxLength={6}
                required
                autoFocus
                placeholder="••••••"
                value={otpCode}
                onChange={(e) =>
                  setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))
                }
                className="w-full min-h-[48px] px-3.5 py-2.5 rounded-md bg-[#25445A] border border-[#D5A66D]/50 text-[#D5A66D] placeholder:text-[#D5A66D]/55 text-center text-lg font-mono font-bold tracking-[0.4em] tabular-nums focus:border-[#D5A66D]"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[44px] px-5 py-2.5 rounded-md bg-[#D5A66D] text-[#25445A] text-sm font-semibold hover:bg-[#D5A66D]/90 disabled:opacity-50 transition-colors cursor-pointer"
            >
              {loading ? 'Verifying & Recording Vote...' : 'Verify OTP & Submit Vote'}
            </button>

            <div className="flex items-center justify-between gap-3 pt-1 text-xs">
              <button
                type="button"
                onClick={() => {
                  setStep('contact');
                  setOtpCode('');
                  setError(null);
                }}
                className="underline underline-offset-4 text-[#D5A66D]/85 hover:text-[#D5A66D] cursor-pointer"
              >
                Change {contactType === 'mobile' ? 'Mobile Number' : 'Email'}
              </button>

              <button
                type="button"
                disabled={resendCooldown > 0 || loading}
                onClick={() => void handleRequestOtp()}
                className="font-mono text-[#D5A66D]/90 hover:text-[#D5A66D] disabled:text-[#D5A66D]/50 cursor-pointer disabled:cursor-not-allowed tabular-nums"
              >
                {resendCooldown > 0
                  ? `Resend OTP in ${resendCooldown}s`
                  : 'Resend OTP'}
              </button>
            </div>
          </form>
        )}

        {/* Step 3: Vote Submitted Success Popup (Rendered ONLY after DB Confirmation) */}
        {step === 'confirmed' && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            data-testid="vote-success-popup"
            className="mt-5 space-y-5 text-center"
          >
            <div className="p-6 rounded-md border border-[#D5A66D]/45 bg-[#D5A66D]/[0.08] space-y-3">
              <motion.div
                initial={{ scale: 0.7, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                className="w-12 h-12 mx-auto rounded-full bg-[#D5A66D] text-[#25445A] flex items-center justify-center"
              >
                <Check className="w-6 h-6 stroke-[2.5]" aria-hidden="true" />
              </motion.div>

              <h3 className="font-display text-lg sm:text-xl font-bold tracking-wide text-[#D5A66D]">
                VOTE SUBMITTED SUCCESSFULLY!
              </h3>

              <p className="text-sm text-[#D5A66D]/95 font-medium">
                Your vote has been recorded.
              </p>

              <p className="text-xs sm:text-sm text-[#D5A66D]/85">
                Thank you for participating in the UP public opinion poll.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <a
                href={`https://wa.me/?text=${whatsappText}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 min-h-[44px] px-4 py-2.5 rounded-md border border-[#D5A66D]/55 text-center text-sm font-medium text-[#D5A66D] hover:bg-[#D5A66D]/10 transition-colors flex items-center justify-center"
              >
                Share on WhatsApp
              </a>
              <button
                type="button"
                onClick={onClose}
                className="flex-1 min-h-[44px] px-4 py-2.5 rounded-md bg-[#D5A66D] text-[#25445A] text-sm font-semibold hover:bg-[#D5A66D]/90 transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
