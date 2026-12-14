import { useEffect, useRef, useState } from 'react';
import { Check, Download, Menu, X } from 'lucide-react';
import type { Language } from '../config/candidates';
import type { Translations } from '../config/i18n';

export type ActiveOverlay =
  | 'none'
  | 'districts'
  | 'how-it-works'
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
    <header className="sticky top-0 z-30 bg-[#E9E4D9] border-b border-[#CFC8BA]">
      <div
        ref={containerRef}
        className="max-w-[920px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between relative"
      >
        <button
          type="button"
          onClick={() => handleNavClick('none')}
          className="min-h-[44px] flex items-baseline gap-3 text-left cursor-pointer pr-2 transition-opacity duration-200 hover:opacity-75"
        >
          <span className="font-editorial text-[22px] sm:text-[24px] font-semibold tracking-[0.06em] uppercase text-[#292B25]">
            {t.brandName}
          </span>
          <span className="hidden sm:inline text-[10px] font-medium uppercase tracking-[0.18em] text-[#596B50]">
            {t.brandSubtitle}
          </span>
        </button>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => handleNavClick('districts')}
            className={`hidden md:inline-flex min-h-[44px] px-3.5 items-center text-[11px] font-medium uppercase tracking-[0.16em] cursor-pointer transition-colors duration-200 rounded-sm ${
              activeOverlay === 'districts'
                ? 'text-[#292B25] bg-[#D9D3C7]/75'
                : 'text-[#54564D] hover:text-[#292B25]'
            }`}
          >
            {t.menuDistrictResults}
          </button>

          <button
            type="button"
            onClick={() => handleNavClick('how-it-works')}
            className={`hidden md:inline-flex min-h-[44px] px-3.5 items-center text-[11px] font-medium uppercase tracking-[0.16em] cursor-pointer transition-colors duration-200 rounded-sm ${
              activeOverlay === 'how-it-works'
                ? 'text-[#292B25] bg-[#D9D3C7]/75'
                : 'text-[#54564D] hover:text-[#292B25]'
            }`}
          >
            {t.howItWorksTitle}
          </button>

          <button
            type="button"
            onClick={() => onChangeLang(lang === 'en' ? 'hi' : 'en')}
            className="hidden sm:inline-flex min-w-[44px] min-h-[44px] px-2.5 items-center justify-center text-[11px] font-medium uppercase tracking-[0.14em] text-[#54564D] hover:text-[#292B25] cursor-pointer transition-colors duration-200"
          >
            {lang === 'en' ? 'हिन्दी' : 'EN'}
          </button>

          <button
            type="button"
            aria-label={t.menuOpenLabel}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
            className="min-w-[44px] min-h-[44px] rounded-sm bg-[#EFEBE2] hover:bg-[#D9D3C7] border border-[#C6BFAE] flex items-center justify-center text-[#292B25] cursor-pointer transition-colors duration-200"
          >
            {menuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>

        {menuOpen && (
          <nav
            aria-label="Primary navigation"
            className="absolute top-[calc(100%+8px)] right-4 sm:right-8 w-[min(300px,calc(100vw-2rem))] bg-[#EFEBE2] border border-[#C6BFAE] rounded-sm shadow-lg p-2 z-40"
          >
            <button
              type="button"
              onClick={() => handleNavClick('none')}
              className={`w-full min-h-[44px] px-3.5 rounded-sm flex items-center justify-between text-sm font-medium cursor-pointer transition-colors duration-150 ${
                activeOverlay === 'none'
                  ? 'bg-[#D9D3C7]/80 text-[#292B25]'
                  : 'text-[#54564D] hover:bg-[#E9E4D9] hover:text-[#292B25]'
              }`}
            >
              <span>{t.menuLeaderboard}</span>
              {activeOverlay === 'none' && <Check className="w-4 h-4 text-[#596B50]" />}
            </button>

            <button
              type="button"
              onClick={() => handleNavClick('districts')}
              className={`w-full min-h-[44px] px-3.5 rounded-sm flex items-center justify-between text-sm font-medium cursor-pointer transition-colors duration-150 ${
                activeOverlay === 'districts'
                  ? 'bg-[#D9D3C7]/80 text-[#292B25]'
                  : 'text-[#54564D] hover:bg-[#E9E4D9] hover:text-[#292B25]'
              }`}
            >
              <span>{t.menuDistrictResults}</span>
              <span className="text-xs font-medium text-[#596B50] tabular-nums">
                75
              </span>
            </button>

            <div className="my-1.5 border-t border-[#D9D3C7]" />

            {(
              [
                ['how-it-works', t.howItWorksTitle],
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
                className={`w-full min-h-[44px] px-3.5 rounded-sm flex items-center justify-between text-sm cursor-pointer transition-colors duration-150 ${
                  activeOverlay === key
                    ? 'bg-[#D9D3C7]/80 text-[#292B25] font-medium'
                    : 'text-[#54564D] hover:bg-[#E9E4D9] hover:text-[#292B25]'
                }`}
              >
                <span>{label}</span>
              </button>
            ))}

            {(canInstallPrompt || showIosInstructions) && (
              <>
                <div className="my-1.5 border-t border-[#D9D3C7]" />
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
                  className="w-full min-h-[44px] px-3.5 rounded-sm flex items-center gap-2.5 text-sm font-medium text-[#292B25] hover:bg-[#E9E4D9] cursor-pointer transition-colors duration-150"
                >
                  <Download className="w-4 h-4 shrink-0 text-[#596B50]" />
                  <span>
                    {canInstallPrompt ? t.menuInstallPwa : t.menuIosInstallPwa}
                  </span>
                </button>
              </>
            )}

            <div className="my-1.5 border-t border-[#D9D3C7]" />

            <div
              role="group"
              aria-label="Language"
              className="p-1 bg-[#E9E4D9] border border-[#D9D3C7] rounded-sm grid grid-cols-2 gap-1"
            >
              <button
                type="button"
                onClick={() => {
                  onChangeLang('en');
                  setMenuOpen(false);
                }}
                aria-pressed={lang === 'en'}
                className={`min-h-[44px] rounded-sm text-xs font-medium cursor-pointer transition-colors duration-150 ${
                  lang === 'en'
                    ? 'bg-[#292B25] text-[#E9E4D9]'
                    : 'text-[#54564D] hover:text-[#292B25]'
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
                className={`min-h-[44px] rounded-sm text-xs font-medium cursor-pointer transition-colors duration-150 ${
                  lang === 'hi'
                    ? 'bg-[#292B25] text-[#E9E4D9]'
                    : 'text-[#54564D] hover:text-[#292B25]'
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
