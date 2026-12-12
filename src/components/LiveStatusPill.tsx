import type { Language } from '../config/candidates';
import type { Translations } from '../config/i18n';

interface LiveStatusPillProps {
  t: Translations;
  lang: Language;
  isOfflineOrError: boolean;
  lastUpdated: number | null;
}

export function LiveStatusPill({
  t,
  lang,
  isOfflineOrError,
  lastUpdated,
}: LiveStatusPillProps) {
  const formattedTime = lastUpdated
    ? new Date(lastUpdated).toLocaleTimeString(lang === 'hi' ? 'hi-IN' : 'en-IN', {
        hour: '2-digit',
        minute: '2-digit',
      })
    : '—';

  if (isOfflineOrError) {
    return (
      <div className="flex justify-center">
        <div
          role="status"
          aria-live="polite"
          className="inline-flex items-center gap-2 rounded-full bg-[#EDEDED] px-3.5 py-1.5 text-xs font-medium text-[#6B6B6B] whitespace-nowrap"
        >
          <span
            aria-hidden="true"
            className="w-2 h-2 rounded-full bg-[#9CA3AF] shrink-0"
          />
          <span>{t.offlineRetrying}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex justify-center">
      <div
        role="status"
        aria-live="polite"
        className="inline-flex items-center gap-2 rounded-full bg-[#eff4ff] px-3.5 py-1.5 text-xs font-medium text-[#2563eb] whitespace-nowrap"
      >
        <span className="relative flex w-2 h-2 shrink-0" aria-hidden="true">
          <span className="live-dot-pulse absolute inset-0 rounded-full bg-[#12b76a]" />
          <span className="relative inline-flex w-2 h-2 rounded-full bg-[#12b76a]" />
        </span>
        <span className="font-semibold tracking-wide">{t.liveBadge}</span>
        <span aria-hidden="true" className="w-px h-3 bg-[#2563eb]/25" />
        <span className="tabular-nums">
          {t.pollOpenUpdated} {formattedTime}
        </span>
      </div>
    </div>
  );
}
