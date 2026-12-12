import { useCallback, useEffect, useState } from 'react';
import firebaseConfig from '../firebase-applet-config.json';
import { CandidateProfileSheet } from './components/CandidateProfileSheet';
import { DistrictResultsView } from './components/DistrictResultsView';
import {
  AboutView,
  ContactView,
  IosInstallDialog,
  PrivacyView,
  TermsView,
} from './components/InfoViews';
import { JanmatHeader, type ActiveOverlay } from './components/JanmatHeader';
import { LeaderboardSection } from './components/LeaderboardSection';
import { LiveStatusPill } from './components/LiveStatusPill';
import { VoteFlowSheet } from './components/VoteFlowSheet';
import { CANDIDATES, type CandidateId, type Language } from './config/candidates';
import { TRANSLATIONS } from './config/i18n';
import { usePWAInstall } from './hooks/usePWAInstall';
import { fetchPollSnapshot } from './lib/janmatFirestore';
import {
  calculateCandidateStandings,
  type CandidateStanding,
  type DistrictStatRecord,
} from './shared/pollMath';

const POLL_REFRESH_MS = 60_000;
const LANG_STORAGE_KEY = 'janmat-lang';

function getInitialLanguage(): Language {
  if (typeof window === 'undefined') return 'en';
  try {
    const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'hi' || saved === 'en') return saved;
  } catch {
    // Ignore storage access failures
  }
  return 'en';
}

export default function App() {
  const [lang, setLang] = useState<Language>(getInitialLanguage);
  const [activeOverlay, setActiveOverlay] = useState<ActiveOverlay>('none');

  const initialStandings = calculateCandidateStandings(CANDIDATES, {});
  const [standings, setStandings] = useState<CandidateStanding[]>(
    initialStandings.standings,
  );
  const [districtStatsBySlug, setDistrictStatsBySlug] = useState<
    Record<string, DistrictStatRecord>
  >({});
  const [lastUpdated, setLastUpdated] = useState<number | null>(() => Date.now());
  const [isOfflineOrError, setIsOfflineOrError] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine === false : false,
  );

  const [googleClientId, setGoogleClientId] = useState<string>(
    () =>
      import.meta.env.VITE_GOOGLE_CLIENT_ID ||
      firebaseConfig.oAuthClientId ||
      '',
  );

  const [profileCandidate, setProfileCandidate] =
    useState<CandidateStanding | null>(null);
  const [voteCandidate, setVoteCandidate] = useState<CandidateStanding | null>(
    null,
  );
  const [sessionVotedCandidateId, setSessionVotedCandidateId] =
    useState<CandidateId | null>(null);

  const {
    canInstallPrompt,
    showIosInstructions,
    promptInstall,
  } = usePWAInstall();

  const t = TRANSLATIONS[lang];

  const handleChangeLang = useCallback((nextLang: Language) => {
    setLang(nextLang);
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, nextLang);
    } catch {
      // Ignore storage access failures
    }
    if (typeof document !== 'undefined') {
      document.documentElement.lang = nextLang;
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    let active = true;
    fetch('/api/config')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { googleClientId?: string } | null) => {
        if (active && data?.googleClientId) {
          setGoogleClientId(data.googleClientId);
        }
      })
      .catch(() => {
        // Keep Vite env / firebase-applet-config.json fallback
      });
    return () => {
      active = false;
    };
  }, []);

  const refreshPoll = useCallback(async () => {
    try {
      const snapshot = await fetchPollSnapshot();
      setStandings(snapshot.standings);
      setDistrictStatsBySlug(snapshot.districtStatsBySlug);
      setLastUpdated(snapshot.lastUpdated);
      setIsOfflineOrError(false);
    } catch {
      setIsOfflineOrError(true);
    }
  }, []);

  useEffect(() => {
    void refreshPoll();
    const intervalId = window.setInterval(() => {
      void refreshPoll();
    }, POLL_REFRESH_MS);

    const onOnline = () => {
      setIsOfflineOrError(false);
      void refreshPoll();
    };
    const onOffline = () => {
      setIsOfflineOrError(true);
    };

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [refreshPoll]);

  const handleScrollToLeaderboard = useCallback(() => {
    const el = document.getElementById('leaderboard');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const handleSelectOverlay = useCallback((next: ActiveOverlay) => {
    setActiveOverlay(next);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F7F7] text-[#0D0D0D]">
      <JanmatHeader
        t={t}
        lang={lang}
        onChangeLang={handleChangeLang}
        activeOverlay={activeOverlay}
        onSelectOverlay={handleSelectOverlay}
        onScrollToLeaderboard={handleScrollToLeaderboard}
        canInstallPrompt={canInstallPrompt}
        showIosInstructions={showIosInstructions}
        onPromptInstall={() => void promptInstall()}
      />

      <main className="flex-1">
        {activeOverlay === 'districts' ? (
          <DistrictResultsView
            lang={lang}
            t={t}
            districtStatsBySlug={districtStatsBySlug}
            onBack={() => handleSelectOverlay('none')}
          />
        ) : activeOverlay === 'about' ? (
          <AboutView
            lang={lang}
            t={t}
            onBack={() => handleSelectOverlay('none')}
          />
        ) : activeOverlay === 'contact' ? (
          <ContactView
            lang={lang}
            t={t}
            onBack={() => handleSelectOverlay('none')}
          />
        ) : activeOverlay === 'privacy' ? (
          <PrivacyView
            lang={lang}
            t={t}
            onBack={() => handleSelectOverlay('none')}
          />
        ) : activeOverlay === 'terms' ? (
          <TermsView
            lang={lang}
            t={t}
            onBack={() => handleSelectOverlay('none')}
          />
        ) : (
          <div className="max-w-[600px] mx-auto px-4 pt-4 sm:pt-6 pb-10 space-y-5 sm:space-y-6">
            {/* Section 1: Hero & Live Status */}
            <section aria-label={t.brandName} className="text-center space-y-3 pt-1">
              <LiveStatusPill
                t={t}
                lang={lang}
                isOfflineOrError={isOfflineOrError}
                lastUpdated={lastUpdated}
              />

              <h1 className="text-[34px] sm:text-[48px] font-medium tracking-[-0.03em] leading-[1.08] text-[#0D0D0D] text-balance">
                {t.heroTitlePrefix}
                <span className="janmat-gradient-text">
                  {t.heroTitleHighlight}
                </span>
                {t.heroTitleSuffix}
              </h1>

              <p className="text-sm sm:text-base text-[#6B6B6B] max-w-md mx-auto">
                {t.heroSubtext}
              </p>

              <div className="pt-0.5">
                <a
                  href="#leaderboard"
                  onClick={(e) => {
                    e.preventDefault();
                    handleScrollToLeaderboard();
                  }}
                  className="min-h-[44px] px-3 inline-flex items-center justify-center text-sm font-medium text-[#2563eb] hover:text-[#1d4ed8] transition-colors"
                >
                  {t.heroCta}
                </a>
              </div>
            </section>

            {/* Section 2: Leaderboard */}
            <LeaderboardSection
              standings={standings}
              lang={lang}
              t={t}
              sessionVotedCandidateId={sessionVotedCandidateId}
              onOpenProfile={(c) => setProfileCandidate(c)}
              onStartVote={(c) => setVoteCandidate(c)}
            />

            {/* Section 3: Minimal Footer */}
            <footer className="pt-4 border-t border-[#E3E3E3] text-center space-y-3">
              <p className="text-xs text-[#6B6B6B] leading-relaxed">
                {t.footerDisclaimer}
              </p>

              <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs text-[#6B6B6B]">
                <button
                  type="button"
                  onClick={() => handleSelectOverlay('districts')}
                  className="min-w-[44px] min-h-[44px] px-2 hover:text-[#0D0D0D] cursor-pointer transition-colors"
                >
                  {t.menuDistrictResults} (75)
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectOverlay('about')}
                  className="min-w-[44px] min-h-[44px] px-2 hover:text-[#0D0D0D] cursor-pointer transition-colors"
                >
                  {t.menuAbout}
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectOverlay('privacy')}
                  className="min-w-[44px] min-h-[44px] px-2 hover:text-[#0D0D0D] cursor-pointer transition-colors"
                >
                  {t.menuPrivacy}
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectOverlay('terms')}
                  className="min-w-[44px] min-h-[44px] px-2 hover:text-[#0D0D0D] cursor-pointer transition-colors"
                >
                  {t.menuTerms}
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectOverlay('contact')}
                  className="min-w-[44px] min-h-[44px] px-2 hover:text-[#0D0D0D] cursor-pointer transition-colors"
                >
                  {t.menuContact}
                </button>
              </div>
            </footer>
          </div>
        )}
      </main>

      <CandidateProfileSheet
        candidate={profileCandidate}
        lang={lang}
        t={t}
        onClose={() => setProfileCandidate(null)}
        onVote={(c) => setVoteCandidate(c)}
      />

      <VoteFlowSheet
        candidate={voteCandidate}
        lang={lang}
        t={t}
        googleClientId={googleClientId}
        onClose={() => setVoteCandidate(null)}
        onVoteSuccess={(votedId) => {
          setSessionVotedCandidateId(votedId);
          void refreshPoll();
        }}
      />

      <IosInstallDialog
        open={activeOverlay === 'ios-install'}
        t={t}
        onClose={() => setActiveOverlay('none')}
      />
    </div>
  );
}
