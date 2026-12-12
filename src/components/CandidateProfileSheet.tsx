import { useEffect } from 'react';
import { X } from 'lucide-react';
import type { Language } from '../config/candidates';
import type { Translations } from '../config/i18n';
import type { CandidateStanding } from '../shared/pollMath';
import { CandidateAvatar } from './CandidateAvatar';

interface CandidateProfileSheetProps {
  candidate: CandidateStanding | null;
  lang: Language;
  t: Translations;
  onClose: () => void;
  onVote: (candidate: CandidateStanding) => void;
}

export function CandidateProfileSheet({
  candidate,
  lang,
  t,
  onClose,
  onVote,
}: CandidateProfileSheetProps) {
  useEffect(() => {
    if (!candidate) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [candidate, onClose]);

  if (!candidate) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="profile-dialog-title"
        className="w-full max-w-[600px] max-h-[90dvh] bg-white rounded-t-3xl sm:rounded-2xl border border-[#E3E3E3] flex flex-col overflow-hidden shadow-xl"
      >
        {/* Sheet Header */}
        <div className="px-5 py-4 border-b border-[#E3E3E3] flex items-center gap-3.5 shrink-0">
          <CandidateAvatar
            src={candidate.photoUrl}
            name={candidate.name[lang]}
            ringColor={candidate.ringColor}
            sizeClass="w-14 h-14"
            priority
          />
          <div className="min-w-0 flex-1">
            <h2
              id="profile-dialog-title"
              className="text-lg font-medium text-[#0D0D0D] leading-snug"
            >
              {candidate.name[lang]}
            </h2>
            <p className="text-xs text-[#6B6B6B] truncate">{candidate.party}</p>
          </div>
          <button
            type="button"
            aria-label={t.closeBtn}
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] rounded-xl bg-[#F7F7F7] hover:bg-[#EDEDED] border border-[#E3E3E3] flex items-center justify-center text-[#0D0D0D] cursor-pointer shrink-0 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="px-5 py-5 overflow-y-auto space-y-5 text-sm">
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#6B6B6B]">
              {t.bornLabel}
            </h3>
            <p className="mt-1 text-[#0D0D0D]">{candidate.born[lang]}</p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#6B6B6B]">
              {t.currentRoleLabel}
            </h3>
            <p className="mt-1 text-[#0D0D0D]">{candidate.currentRole[lang]}</p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#6B6B6B]">
              {t.aboutLabel}
            </h3>
            <p className="mt-1 text-[#0D0D0D] leading-relaxed">
              {candidate.about[lang]}
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#6B6B6B]">
              {t.timelineLabel}
            </h3>
            <ul className="mt-2 space-y-2.5">
              {candidate.timeline[lang].map((item, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 text-[#0D0D0D] leading-relaxed"
                >
                  <span
                    aria-hidden="true"
                    className="w-1.5 h-1.5 rounded-full bg-[#2563eb] mt-2 shrink-0"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <p className="pt-4 border-t border-[#E3E3E3] text-xs text-[#6B6B6B] leading-relaxed">
            {t.profileFootnote}
          </p>
        </div>

        {/* Sticky Bottom CTA */}
        <div className="px-5 py-4 border-t border-[#E3E3E3] bg-white shrink-0">
          <button
            type="button"
            onClick={() => {
              const target = candidate;
              onClose();
              onVote(target);
            }}
            className="min-h-[48px] w-full px-5 rounded-xl bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-sm font-medium cursor-pointer transition-colors"
          >
            {t.voteForPrefix} {candidate.name[lang]}
          </button>
        </div>
      </div>
    </div>
  );
}
