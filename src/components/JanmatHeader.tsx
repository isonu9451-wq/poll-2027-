import { useEffect, useRef, useState } from 'react';
import { Check, Download, Menu, X } from 'lucide-react';
import type { Language } from '../config/candidates';
import type { Translations } from '../config/i18n';

export type ActiveOverlay =
  | 'none'
  | 'districts'
  | 'about'
  | 'contact'
  | 'privacy'
  | 'terms'
  | 'ios-install';

interface JanmatHeaderProps {
  t: Translations;
  lang: Language;
  onChangeLang: (lang: Language) => void;
  activeOverlay: ActiveOverlay;
  onSelectOverlay: (overlay: ActiveOverlay) => void;
  onScrollToLeaderboard: () => void;
  canInstallPrompt: boolean;
  showIosInstructions: boolean;
  onPromptInstall: () => void;
}

export function JanmatHeader({
  t,
  lang,
  onChangeLang,
  activeOverlay,
  onSelectOverlay,
  onScrollToLeaderboard,
  canInstallPrompt,
  showIosInstructions,
  onPromptInstall,
}: JanmatHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    const onPointerDown = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [menuOpen]);

  const handleNavClick = (overlay: ActiveOverlay) => {
    setMenuOpen(false);
    if (overlay === 'none') {
      onSelectOverlay('none');
      onScrollToLeaderboard();
    } else {
      onSelectOverlay(overlay);
    }
  };

  return (
    <header className="sticky top-0 z-30 bg-[#F7F7F7]/95 backdrop-blur-sm border-b border-[#E3E3E3]">
      <div
        ref={containerRef}
        className="max-w-[600px] mx-auto px-4 h-16 flex items-center justify-between relative"
      >
        <button
          type="button"
          onClick={() => handleNavClick('none')}
          className="min-h-[44px] flex items-center gap-3 text-left cursor-pointer rounded-xl pr-2"
        >
          <span
            aria-hidden="true"
            className="w-9 h-9 rounded-full janmat-gradient text-white flex items-center justify-center text-base font-semibold shrink-0 shadow-xs"
          >
            {t.monogram}
          </span>
          <span className="leading-tight">
            <span className="block text-[15px] font-semibold tracking-tight text-[#0D0D0D]">
              {t.brandName}
            </span>
            <span className="block text-[11px] font-medium text-[#6B6B6B]">
              {t.brandSubtitle}
            </span>
          </span>
        </button>

        <button
          type="button"
          aria-label={t.menuOpenLabel}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((prev) => !prev)}
          className="min-w-[44px] min-h-[44px] rounded-xl bg-white border border-[#E3E3E3] flex items-center justify-center text-[#0D0D0D] hover:bg-[#F7F7F7] cursor-pointer transition-colors"
        >
          {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>

        {menuOpen && (
          <nav
            aria-label="Primary navigation"
            className="absolute top-[calc(100%+6px)] right-4 w-[min(320px,calc(100vw-2rem))] bg-white border border-[#E3E3E3] rounded-2xl shadow-lg p-2 z-40"
          >
            <button
              type="button"
              onClick={() => handleNavClick('none')}
              className={`w-full min-h-[44px] px-3.5 rounded-xl flex items-center justify-between text-sm font-medium cursor-pointer transition-colors ${
                activeOverlay === 'none'
                  ? 'bg-[#eff4ff] text-[#2563eb]'
                  : 'text-[#0D0D0D] hover:bg-[#F7F7F7]'
              }`}
            >
              <span>{t.menuLeaderboard}</span>
              {activeOverlay === 'none' && <Check className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => handleNavClick('districts')}
              className={`w-full min-h-[44px] px-3.5 rounded-xl flex items-center justify-between text-sm font-medium cursor-pointer transition-colors ${
                activeOverlay === 'districts'
                  ? 'bg-[#eff4ff] text-[#2563eb]'
                  : 'text-[#0D0D0D] hover:bg-[#F7F7F7]'
              }`}
            >
              <span>{t.menuDistrictResults}</span>
              <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-[#F7F7F7] border border-[#E3E3E3] text-[#0D0D0D] tabular-nums">
                75
              </span>
            </button>

            <div className="my-1.5 border-t border-[#E3E3E3]" />

            {(
              [
                ['about', t.menuAbout],
                ['contact', t.menuContact],
                ['privacy', t.menuPrivacy],
                ['terms', t.menuTerms],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => handleNavClick(key)}
                className={`w-full min-h-[44px] px-3.5 rounded-xl flex items-center justify-between text-sm cursor-pointer transition-colors ${
                  activeOverlay === key
                    ? 'bg-[#eff4ff] text-[#2563eb] font-medium'
                    : 'text-[#0D0D0D] hover:bg-[#F7F7F7]'
                }`}
              >
                <span>{label}</span>
              </button>
            ))}

            {(canInstallPrompt || showIosInstructions) && (
              <>
                <div className="my-1.5 border-t border-[#E3E3E3]" />
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    if (canInstallPrompt) {
                      onPromptInstall();
                    } else {
                      onSelectOverlay('ios-install');
                    }
                  }}
                  className="w-full min-h-[44px] px-3.5 rounded-xl flex items-center gap-2.5 text-sm font-medium text-[#2563eb] hover:bg-[#eff4ff] cursor-pointer transition-colors"
                >
                  <Download className="w-4 h-4 shrink-0" />
                  <span>
                    {canInstallPrompt ? t.menuInstallPwa : t.menuIosInstallPwa}
                  </span>
                </button>
              </>
            )}

            <div className="my-1.5 border-t border-[#E3E3E3]" />

            <div
              role="group"
              aria-label="Language"
              className="p-1 bg-[#F7F7F7] rounded-xl grid grid-cols-2 gap-1"
            >
              <button
                type="button"
                onClick={() => {
                  onChangeLang('en');
                  setMenuOpen(false);
                }}
                aria-pressed={lang === 'en'}
                className={`min-h-[44px] rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                  lang === 'en'
                    ? 'bg-white text-[#0D0D0D] shadow-xs border border-[#E3E3E3]'
                    : 'text-[#6B6B6B] hover:text-[#0D0D0D]'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => {
                  onChangeLang('hi');
                  setMenuOpen(false);
                }}
                aria-pressed={lang === 'hi'}
                className={`min-h-[44px] rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                  lang === 'hi'
                    ? 'bg-white text-[#0D0D0D] shadow-xs border border-[#E3E3E3]'
                    : 'text-[#6B6B6B] hover:text-[#0D0D0D]'
                }`}
              >
                हिन्दी
              </button>
            </div>
          </nav>
        )}
      </div>
    </header>
  );
}
