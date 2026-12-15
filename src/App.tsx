import { useCallback, useEffect, useState } from 'react';
import firebaseConfig from '../firebase-applet-config.json';
import { CandidateProfileSheet } from './components/CandidateProfileSheet';
import { DistrictResultsView } from './components/DistrictResultsView';
import {
  AboutView,
  ContactView,
  HowItWorksView,
  IosInstallDialog,
  PrivacyView,
  TermsView,
} from './components/InfoViews';
import { JanmatHeader, type ActiveOverlay } from './components/JanmatHeader';
import { LeaderboardSection } from './components/LeaderboardSection';
import { VoteFlowSheet } from './components/VoteFlowSheet';
import { CANDIDATES, type CandidateId, type Language } from './config/candidates';
import { TRANSLATIONS } from './config/i18n';
import { usePWAInstall } from './hooks/usePWAInstall';
import {
  clearPendingGoogleRedirect,
  formatGoogleAuthError,
  readPendingGoogleRedirect,
} from './lib/googleSignInFlow';
import {
  consumeGoogleRedirectResult,
  fetchPollSnapshot,
  type GoogleAuthTokens,
} from './lib/janmatFirestore';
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
  const [initialDistrictSlug, setInitialDistrictSlug] = useState<string | null>(
    null,
  );

  const initialStandings = calculateCandidateStandings(CANDIDATES, {});
  const [standings, setStandings] = useState<CandidateStanding[]>(
    initialStandings.standings,
  );
  const [districtStatsBySlug, setDistrictStatsBySlug] = useState<
    Record<string, DistrictStatRecord>
  >({});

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
  const [initialRedirectAuth, setInitialRedirectAuth] =
    useState<GoogleAuthTokens | null>(null);
  const [initialRedirectError, setInitialRedirectError] = useState<string | null>(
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
    const pending = readPendingGoogleRedirect();

    consumeGoogleRedirectResult()
      .then((tokens) => {
        if (!active) return;
        if (tokens) {
          clearPendingGoogleRedirect();
          const targetId = pending?.candidateId ?? CANDIDATES[0].id;
          const matched =
            standings.find((c) => c.id === targetId) ?? standings[0];
          setInitialRedirectAuth(tokens);
          setInitialRedirectError(null);
          setVoteCandidate(matched);
        } else if (pending) {
          clearPendingGoogleRedirect();
          const matched =
            standings.find((c) => c.id === pending.candidateId) ?? standings[0];
          setInitialRedirectAuth(null);
          setInitialRedirectError(
            lang === 'hi'
              ? 'ब्राउज़र ने रीडायरेक्ट साइन-इन सत्र ब्लॉक कर दिया। कृपया इस साइट के लिए पॉप-अप अनुमति दें और फिर से प्रयास करें।'
              : 'Your browser blocked the redirect sign-in session. Please allow popups for this site and tap Continue with Google again.',
          );
          setVoteCandidate(matched);
        }
      })
      .catch((err: unknown) => {
        if (!active) return;
        clearPendingGoogleRedirect();
        if (pending) {
          const matched =
            standings.find((c) => c.id === pending.candidateId) ?? standings[0];
          setInitialRedirectAuth(null);
          setInitialRedirectError(formatGoogleAuthError(err, lang));
          setVoteCandidate(matched);
        }
      });

    return () => {
      active = false;
    };
    // Run once on mount to complete any pending OAuth redirect flow
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
    } catch {
      // Preserve last known poll snapshot silently
    }
  }, []);

  useEffect(() => {
    void refreshPoll();
    const intervalId = window.setInterval(() => {
      void refreshPoll();
    }, POLL_REFRESH_MS);

    const onOnline = () => {
      void refreshPoll();
    };

    window.addEventListener('online', onOnline);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('online', onOnline);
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
    if (next !== 'districts') {
      setInitialDistrictSlug(null);
    }
    setActiveOverlay(next);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#E9E4D9] text-[#292B25]">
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
            initialDistrictSlug={initialDistrictSlug}
            onBack={() => handleSelectOverlay('none')}
          />
        ) : activeOverlay === 'how-it-works' ? (
          <HowItWorksView
            lang={lang}
            t={t}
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
          <div className="max-w-[920px] mx-auto px-4 sm:px-8 pt-10 sm:pt-16 pb-12 space-y-12 sm:space-y-16">
            {/* Minimal Editorial Hero Section */}
            <section
              aria-label={t.brandName}
              className="text-center space-y-3 pb-8 sm:pb-10 border-b border-[#CFC8BA]"
            >
              <p className="text-[10px] sm:text-[11px] font-medium uppercase tracking-[0.22em] text-[#596B50]">
                {lang === 'hi' ? 'उत्तर प्रदेश' : 'Uttar Pradesh'} · 75 {t.districtsLedUnit}
              </p>

              <h1 className="font-editorial text-[38px] sm:text-[54px] lg:text-[60px] font-medium tracking-[-0.02em] leading-[1.03] text-[#292B25] text-balance max-w-2xl mx-auto">
                {t.heroTitlePrefix}
                {t.heroTitleHighlight}
                {t.heroTitleSuffix}
              </h1>
            </section>

            {/* Featured #1, Runners-Up #2–#3, Single Ad Banner & #4+ Rows */}
            <LeaderboardSection
              standings={standings}
              lang={lang}
              t={t}
              sessionVotedCandidateId={sessionVotedCandidateId}
              onOpenProfile={(c) => setProfileCandidate(c)}
              onStartVote={(c) => setVoteCandidate(c)}
            />

            {/* Refined Minimal Luxury Footer */}
            <footer className="pt-8 border-t border-[#CFC8BA] space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <span className="font-editorial text-lg font-semibold tracking-[0.06em] uppercase text-[#292B25]">
                    {t.brandName}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-x-1 sm:gap-x-2 gap-y-1 text-xs text-[#54564D]">
                  <button
                    type="button"
                    onClick={() => handleSelectOverlay('about')}
                    className="min-w-[44px] min-h-[44px] px-2 hover:text-[#292B25] cursor-pointer transition-colors"
                  >
                    {t.menuAbout}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectOverlay('privacy')}
                    className="min-w-[44px] min-h-[44px] px-2 hover:text-[#292B25] cursor-pointer transition-colors"
                  >
                    {t.menuPrivacy}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectOverlay('terms')}
                    className="min-w-[44px] min-h-[44px] px-2 hover:text-[#292B25] cursor-pointer transition-colors"
                  >
                    {t.menuTerms}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectOverlay('contact')}
                    className="min-w-[44px] min-h-[44px] px-2 hover:text-[#292B25] cursor-pointer transition-colors"
                  >
                    {t.menuContact}
                  </button>
                </div>
              </div>

              <p className="text-xs text-[#54564D] leading-relaxed border-t border-[#D9D3C7] pt-4">
                {t.footerDisclaimer}
              </p>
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
        initialRedirectAuth={initialRedirectAuth}
        initialRedirectError={initialRedirectError}
        onConsumeInitialRedirect={() => {
          setInitialRedirectAuth(null);
          setInitialRedirectError(null);
        }}
        onClose={() => {
          setVoteCandidate(null);
          setInitialRedirectAuth(null);
          setInitialRedirectError(null);
        }}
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
