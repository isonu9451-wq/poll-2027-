import { Menu, X } from 'lucide-react';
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
}

const NAV_ITEMS: Array<{ label: string; route: AppRoute }> = [
  { label: 'Leaderboard', route: '/' },
  { label: 'About', route: '/about' },
  { label: 'Contact', route: '/contact' },
  { label: 'Privacy', route: '/privacy' },
  { label: 'Terms', route: '/terms' },
];

export function TopBar({ currentRoute, onNavigate }: TopBarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLinkClick = (route: AppRoute) => {
    setMobileMenuOpen(false);
    onNavigate(route);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#252525]/95 backdrop-blur-sm border-b border-[#C7C7C7]/25">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Brand Wordmark */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            handleLinkClick('/');
          }}
          className="font-display text-lg sm:text-xl font-semibold tracking-tight text-[#C7C7C7] whitespace-nowrap shrink-0"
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
                    ? 'text-[#C7C7C7] border-[#C7C7C7]'
                    : 'text-[#C7C7C7]/85 border-transparent hover:text-[#C7C7C7] hover:border-[#C7C7C7]/50'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Mobile Menu Toggle */}
        <div className="flex items-center md:hidden shrink-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex items-center justify-center w-10 h-10 rounded-md border border-[#C7C7C7]/35 text-[#C7C7C7] hover:bg-[#C7C7C7]/10 transition-colors cursor-pointer"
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
          className="md:hidden border-t border-[#C7C7C7]/25 bg-[#252525] px-4 py-3 flex flex-col gap-1"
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
                    ? 'bg-[#C7C7C7]/15 text-[#C7C7C7]'
                    : 'text-[#C7C7C7]/85 hover:bg-[#C7C7C7]/10 hover:text-[#C7C7C7]'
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
