import { Menu, Share2, X } from 'lucide-react';
import { useState } from 'react';

export type AppRoute =
  | '/'
  | '/about'
  | '/contact'
  | '/privacy'
  | '/terms'
  | '/admin';

interface TopBarProps {
  currentRoute: string;
  onNavigate: (route: AppRoute) => void;
  onOpenShare: () => void;
}

const NAV_ITEMS: Array<{ label: string; route: AppRoute }> = [
  { label: 'Leaderboard', route: '/' },
  { label: 'About', route: '/about' },
  { label: 'Contact', route: '/contact' },
  { label: 'Privacy', route: '/privacy' },
  { label: 'Terms', route: '/terms' },
];

export function TopBar({ currentRoute, onNavigate, onOpenShare }: TopBarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLinkClick = (route: AppRoute) => {
    setMobileMenuOpen(false);
    onNavigate(route);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#0B0B0D]/95 backdrop-blur-sm border-b border-[#A6A9AD]/15">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Brand Wordmark */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            handleLinkClick('/');
          }}
          className="font-display text-lg sm:text-xl font-semibold tracking-tight text-[#A6A9AD] whitespace-nowrap shrink-0"
        >
          UP 2027
        </a>

        {/* Zone 2: Clean Single-Line Nav Links */}
        <nav
          aria-label="Primary Navigation"
          className="hidden md:flex items-center gap-6 text-sm font-medium"
        >
          {NAV_ITEMS.map((item) => {
            const active =
              item.route === '/'
                ? currentRoute === '/' || currentRoute.startsWith('/candidate/')
                : currentRoute === item.route;
            return (
              <a
                key={item.route}
                href={item.route}
                onClick={(e) => {
                  e.preventDefault();
                  handleLinkClick(item.route);
                }}
                className={`whitespace-nowrap shrink-0 py-1 border-b transition-colors duration-150 ${
                  active
                    ? 'text-[#A6A9AD] border-[#A6A9AD]'
                    : 'text-[#A6A9AD]/70 border-transparent hover:text-[#A6A9AD] hover:border-[#A6A9AD]/40'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action + Mobile Menu Toggle */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenShare}
            className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-md bg-[#A6A9AD] text-[#0B0B0D] text-xs sm:text-sm font-semibold hover:bg-[#A6A9AD]/90 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Share Poll</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-md border border-[#A6A9AD]/25 text-[#A6A9AD] hover:bg-[#A6A9AD]/10 transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? (
              <X className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Menu className="w-5 h-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile Navigation"
          className="md:hidden border-t border-[#A6A9AD]/15 bg-[#0B0B0D] px-4 py-3 flex flex-col gap-1"
        >
          {NAV_ITEMS.map((item) => {
            const active =
              item.route === '/'
                ? currentRoute === '/' || currentRoute.startsWith('/candidate/')
                : currentRoute === item.route;
            return (
              <a
                key={item.route}
                href={item.route}
                onClick={(e) => {
                  e.preventDefault();
                  handleLinkClick(item.route);
                }}
                className={`px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${
                  active
                    ? 'bg-[#A6A9AD]/10 text-[#A6A9AD]'
                    : 'text-[#A6A9AD]/75 hover:bg-[#A6A9AD]/5 hover:text-[#A6A9AD]'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>
      )}
    </header>
  );
}
