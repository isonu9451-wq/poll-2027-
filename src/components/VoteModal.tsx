import { Check, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { submitMobileVote, VoteUserError } from '../lib/pollFirestore';
import { DEFAULT_POLL_ID, type RankedCandidate } from '../shared/pollLogic';
import { CandidateAvatar } from './CandidateAvatar';

interface VoteModalProps {
  candidate: RankedCandidate | null;
  pollId?: string;
  onClose: () => void;
}

export function VoteModal({
  candidate,
  pollId = DEFAULT_POLL_ID,
  onClose,
}: VoteModalProps) {
  const [step, setStep] = useState<'mobile' | 'confirmed'>('mobile');
  const [mobile, setMobile] = useState('');
  const [confirmedMobile, setConfirmedMobile] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!candidate) return;
    setStep('mobile');
    setMobile('');
    setConfirmedMobile('');
    setError(null);
  }, [candidate]);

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

  const handleSubmitVote = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const result = await submitMobileVote({
        pollId,
        candidateId: candidate.docId || String(candidate.id),
        candidateName: candidate.name,
        mobileInput: mobile,
      });
      setConfirmedMobile(result.mobileNumber);
      setStep('confirmed');
    } catch (err) {
      if (err instanceof VoteUserError) {
        setError(err.message);
      } else {
        setError('Unable to record your vote right now. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const whatsappText = encodeURIComponent(
    `I just voted for ${candidate.name} (${candidate.partyShort}) in the Uttar Pradesh 2027 Public Choice poll ("Who Should Lead Uttar Pradesh?"). Cast your vote and view live results: ${window.location.origin}`,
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
                {step === 'confirmed' ? 'Vote Recorded' : 'Cast Your Vote'}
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
          <form onSubmit={handleSubmitVote} className="mt-5 space-y-4">
            <p className="text-xs sm:text-sm text-[#A6A9AD]/75 leading-relaxed">
              Enter your 10-digit Indian mobile number to submit one vote for{' '}
              <span className="text-[#A6A9AD] font-medium">{candidate.name}</span>.
              Your submitted mobile number is stored in a protected administrator-only
              record to enforce one vote per number in this poll.
            </p>

            <div>
              <label
                htmlFor="voter-mobile-input"
                className="block text-xs font-mono uppercase tracking-wider text-[#A6A9AD]/75 mb-1.5"
              >
                10-Digit Indian Mobile Number
              </label>
              <input
                id="voter-mobile-input"
                type="tel"
                inputMode="numeric"
                required
                autoFocus
                placeholder="9876543210"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-md bg-[#0B0B0D] border border-[#A6A9AD]/30 text-[#A6A9AD] placeholder:text-[#A6A9AD]/35 text-sm font-mono tabular-nums focus:border-[#A6A9AD]"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[44px] px-5 py-2.5 rounded-md bg-[#A6A9AD] text-[#0B0B0D] text-sm font-semibold hover:bg-[#A6A9AD]/90 disabled:opacity-50 transition-colors cursor-pointer"
            >
              {loading ? 'Submitting Vote...' : `Submit Vote for ${candidate.name}`}
            </button>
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
                  Vote Submitted for {candidate.name}
                </h3>
                <p className="mt-1 text-xs sm:text-sm text-[#A6A9AD]/75">
                  Your vote has been recorded in the live Uttar Pradesh 2027
                  public leaderboard.
                </p>
                {confirmedMobile && (
                  <p className="mt-2 text-xs font-mono text-[#A6A9AD] tabular-nums">
                    Submitted Mobile: +91 {confirmedMobile} · Poll: {pollId}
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
