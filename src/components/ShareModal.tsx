import { Check, Copy, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { RankedCandidate } from '../shared/pollLogic';

interface ShareModalProps {
  open: boolean;
  topThree: RankedCandidate[];
  totalVotes: number;
  focusedCandidate?: RankedCandidate | null;
  onClose: () => void;
}

export function ShareModal({
  open,
  topThree,
  totalVotes,
  focusedCandidate,
  onClose,
}: ShareModalProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    setCopied(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) {
    return null;
  }

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const summaryLines = topThree
    .map(
      (c) =>
        `#${c.rank} ${c.name} (${c.partyShort}) — ${c.percentage.toFixed(1)}%`,
    )
    .join('\n');

  const shareText = focusedCandidate
    ? `Uttar Pradesh 2027 – Public Choice ("Who Should Lead Uttar Pradesh?")\n${focusedCandidate.name} (${focusedCandidate.party}) is currently Ranked #${focusedCandidate.rank} with ${focusedCandidate.percentage.toFixed(1)}% (${focusedCandidate.votes} votes).\n\nVote and see live standings: ${origin}/candidate/${focusedCandidate.slug}`
    : `WHO SHOULD LEAD UTTAR PRADESH? – Uttar Pradesh 2027 Public Choice\nTotal Submitted Votes: ${totalVotes.toLocaleString('en-IN')}\n\nCurrent Top 3:\n${summaryLines}\n\nCast your vote: ${origin}`;

  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(shareText)}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: 'WHO SHOULD LEAD UTTAR PRADESH? – Uttar Pradesh 2027',
          text: shareText,
          url: origin,
        });
      } catch {
        // user dismissed share sheet
      }
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#25445A]/85 backdrop-blur-xs p-4"
    >
      <div className="w-full max-w-md bg-[#25445A] border border-[#D5A66D]/35 rounded-lg p-6 text-[#D5A66D]">
        <div className="flex items-center justify-between pb-4 border-b border-[#D5A66D]/25">
          <h2 id="share-modal-title" className="font-display text-xl font-semibold">
            Share Live UP 2027 Poll
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share dialog"
            className="w-9 h-9 rounded-md border border-[#D5A66D]/30 flex items-center justify-center text-[#D5A66D]/85 hover:text-[#D5A66D] cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <pre className="mt-4 p-3.5 rounded-md border border-[#D5A66D]/25 bg-[#D5A66D]/[0.05] text-xs font-mono text-[#D5A66D]/90 whitespace-pre-wrap leading-relaxed">
          {shareText}
        </pre>

        <div className="mt-5 flex flex-col gap-3">
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full min-h-[44px] px-4 py-2.5 rounded-md bg-[#D5A66D] text-[#25445A] text-sm font-semibold hover:bg-[#D5A66D]/90 transition-colors flex items-center justify-center"
          >
            Share on WhatsApp
          </a>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="flex-1 min-h-[44px] px-4 py-2.5 rounded-md border border-[#D5A66D]/45 text-sm font-medium text-[#D5A66D] hover:border-[#D5A66D]/75 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4" aria-hidden="true" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" aria-hidden="true" />
                  <span>Copy Summary</span>
                </>
              )}
            </button>

            {typeof navigator !== 'undefined' && typeof navigator.share === 'function' && (
              <button
                type="button"
                onClick={() => void handleNativeShare()}
                className="flex-1 min-h-[44px] px-4 py-2.5 rounded-md border border-[#D5A66D]/45 text-sm font-medium text-[#D5A66D] hover:border-[#D5A66D]/75 transition-colors cursor-pointer"
              >
                Device Share
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
