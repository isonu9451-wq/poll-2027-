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
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#292B25]/55"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="profile-dialog-title"
        className="w-full max-w-[600px] max-h-[90dvh] bg-[#EFEBE2] rounded-t-xl sm:rounded-sm border border-[#B49A70]/60 flex flex-col overflow-hidden shadow-xl"
      >
        {/* Sheet Header */}
        <div className="px-5 py-4 border-b border-[#CFC8BA] flex items-center gap-3.5 shrink-0">
          <CandidateAvatar
            src={candidate.photoUrl}
            name={candidate.name[lang]}
            sizeClass="w-14 h-14"
            priority
          />
          <div className="min-w-0 flex-1">
            <h2
              id="profile-dialog-title"
              className="font-editorial text-xl sm:text-2xl font-medium text-[#292B25] leading-snug"
            >
              {candidate.name[lang]}
            </h2>
            <p className="text-[11px] uppercase tracking-[0.14em] text-[#596B50] truncate mt-0.5">
              {candidate.party}
            </p>
          </div>
          <button
            type="button"
            aria-label={t.closeBtn}
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] rounded-sm bg-[#E9E4D9] hover:bg-[#D9D3C7] border border-[#C6BFAE] flex items-center justify-center text-[#292B25] cursor-pointer shrink-0 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="px-5 py-5 overflow-y-auto space-y-5 text-sm">
          <div>
            <h3 className="text-[10px] font-medium uppercase tracking-[0.18em] text-[#596B50]">
              {t.bornLabel}
            </h3>
            <p className="mt-1 text-[#292B25]">{candidate.born[lang]}</p>
          </div>

          <div>
            <h3 className="text-[10px] font-medium uppercase tracking-[0.18em] text-[#596B50]">
              {t.currentRoleLabel}
            </h3>
            <p className="mt-1 text-[#292B25]">{candidate.currentRole[lang]}</p>
          </div>

          <div>
            <h3 className="text-[10px] font-medium uppercase tracking-[0.18em] text-[#596B50]">
              {t.aboutLabel}
            </h3>
            <p className="mt-1 text-[#54564D] leading-relaxed">
              {candidate.about[lang]}
            </p>
          </div>

          <div>
            <h3 className="text-[10px] font-medium uppercase tracking-[0.18em] text-[#596B50]">
              {t.timelineLabel}
            </h3>
            <ul className="mt-2.5 space-y-2.5">
              {candidate.timeline[lang].map((item, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 text-[#54564D] leading-relaxed"
                >
                  <span
                    aria-hidden="true"
                    className="w-1.5 h-1.5 rounded-full bg-[#B49A70] mt-2 shrink-0"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <p className="pt-4 border-t border-[#D9D3C7] text-xs text-[#54564D] leading-relaxed">
            {t.profileFootnote}
          </p>
        </div>

        {/* Sticky Bottom CTA */}
        <div className="px-5 py-4 border-t border-[#CFC8BA] bg-[#E9E4D9] shrink-0">
          <button
            type="button"
            onClick={() => {
              const target = candidate;
              onClose();
              onVote(target);
            }}
            className="min-h-[48px] w-full px-5 rounded-sm bg-[#292B25] hover:bg-[#1B1D19] text-[#E9E4D9] border border-[#292B25] hover:border-[#B49A70] text-xs font-medium uppercase tracking-[0.16em] cursor-pointer transition-all duration-200 active:scale-[0.98]"
          >
            {t.voteForPrefix} {candidate.name[lang]}
          </button>
        </div>
      </div>
    </div>
  );
}
