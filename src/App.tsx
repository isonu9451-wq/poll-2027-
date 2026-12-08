import { useCallback, useEffect, useMemo, useState } from 'react';
import { AdBannerSlot } from './components/AdBannerSlot';
import { AdminDashboard } from './components/AdminDashboard';
import { CandidateProfileModal } from './components/CandidateProfileModal';
import { RemainingCandidatesList } from './components/RemainingCandidatesList';
import { ShareModal } from './components/ShareModal';
import {
  AboutPage,
  ContactPage,
  PrivacyPolicyPage,
  TermsPage,
} from './components/StaticPages';
import { TopBar, type AppRoute } from './components/TopBar';
import { TopThreeLeaderboard } from './components/TopThreeLeaderboard';
import { VoteModal } from './components/VoteModal';
import { subscribePublicPoll } from './lib/pollFirestore';
import {
  DEFAULT_POLL_ID,
  type PollResponse,
  type RankedCandidate,
} from './shared/pollLogic';

export default function App() {
  const [route, setRoute] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.pathname : '/',
  );
  const [poll, setPoll] = useState<PollResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryCounter, setRetryCounter] = useState(0);

  const [selectedCandidateSlug, setSelectedCandidateSlug] = useState<string | null>(
    () => {
      if (typeof window === 'undefined') return null;
      const m = /^\/candidate\/([^/]+)$/.exec(window.location.pathname);
      return m ? decodeURIComponent(m[1]) : null;
    },
  );
  const [voteCandidate, setVoteCandidate] = useState<RankedCandidate | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [shareFocusedCandidate, setShareFocusedCandidate] =
    useState<RankedCandidate | null>(null);

  const navigate = useCallback((nextPath: AppRoute | string) => {
    if (typeof window !== 'undefined' && window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    setRoute(nextPath);
    const m = /^\/candidate\/([^/]+)$/.exec(nextPath);
    setSelectedCandidateSlug(m ? decodeURIComponent(m[1]) : null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onPopState = () => {
      const path = window.location.pathname;
      setRoute(path);
      const m = /^\/candidate\/([^/]+)$/.exec(path);
      setSelectedCandidateSlug(m ? decodeURIComponent(m[1]) : null);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    setLoading(true);
    const unsub = subscribePublicPoll(
      DEFAULT_POLL_ID,
      false,
      (snapshot) => {
        setPoll(snapshot);
        setLoading(false);
        setError(null);
      },
      (errMessage) => {
        setError(
          errMessage ||
            'Unable to load Uttar Pradesh 2027 poll standings. Please retry.',
        );
        setLoading(false);
      },
    );

    return unsub;
  }, [retryCounter]);

  const activeProfileCandidate = useMemo(() => {
    if (!poll || !selectedCandidateSlug) return null;
    return (
      poll.candidates.find((c) => c.slug === selectedCandidateSlug) ?? null
    );
  }, [poll, selectedCandidateSlug]);

  const displayedTopThree = poll?.topThree ?? [];
  const displayedRemaining = poll?.remaining ?? [];

  const handleOpenCandidate = (candidate: RankedCandidate) => {
    navigate(`/candidate/${candidate.slug}`);
  };

  const handleCloseCandidate = () => {
    navigate('/');
  };

  const renderHomePage = () => {
    if (loading) {
      return (
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 space-y-10">
          <div className="text-center space-y-3">
            <div className="h-9 w-72 sm:w-96 mx-auto bg-[#C7C7C7]/15 rounded animate-pulse" />
            <div className="h-5 w-56 mx-auto bg-[#C7C7C7]/15 rounded animate-pulse" />
          </div>
          <div className="grid grid-cols-3 gap-6 items-end pt-6">
            <div className="w-36 h-36 mx-auto rounded-full bg-[#C7C7C7]/15 animate-pulse" />
            <div className="w-48 h-48 mx-auto rounded-full bg-[#C7C7C7]/20 animate-pulse" />
            <div className="w-36 h-36 mx-auto rounded-full bg-[#C7C7C7]/15 animate-pulse" />
          </div>
        </div>
      );
    }

    if (error || !poll) {
      return (
        <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
          <h1 className="font-display text-2xl font-semibold text-[#C7C7C7]">
            Unable to Load Public Poll
          </h1>
          <p className="text-sm text-[#C7C7C7]/85">{error}</p>
          <button
            type="button"
            onClick={() => setRetryCounter((n) => n + 1)}
            className="min-h-[44px] px-6 py-2.5 rounded-md bg-[#C7C7C7] text-[#252525] text-sm font-semibold cursor-pointer"
          >
            Retry
          </button>
        </div>
      );
    }

    const formattedUpdated = new Date(poll.lastUpdated).toLocaleString(
      'en-IN',
      {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      },
    );

    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-5 sm:pt-7 pb-10">
        {/* Minimal Two-Line Hero Header */}
        <section className="text-center max-w-3xl mx-auto">
          <h1 className="font-display text-2xl sm:text-5xl font-bold tracking-tight text-[#C7C7C7] text-balance">
            {poll.settings.title}
          </h1>
          <p className="mt-1.5 text-sm sm:text-lg text-[#C7C7C7]/90 font-medium">
            {poll.settings.subtitle}
          </p>
        </section>

        {/* Top Horizontal Banner Advertisement Placement */}
        <AdBannerSlot placement="top" />

        {/* Empty State if zero candidates exist */}
        {poll.candidates.length === 0 ? (
          <div className="mt-8 py-12 text-center border-y border-[#C7C7C7]/25">
            <h2 className="font-display text-xl text-[#C7C7C7]">
              No Active CM Candidates Available
            </h2>
            <p className="mt-2 text-sm text-[#C7C7C7]/85">
              Candidates for the Uttar Pradesh 2027 poll are currently being
              updated.
            </p>
          </div>
        ) : (
          <>
            <TopThreeLeaderboard
              topThree={displayedTopThree}
              pollOpen={poll.settings.isOpen}
              onSelectCandidate={handleOpenCandidate}
              onVoteCandidate={(c) => setVoteCandidate(c)}
            />

            <RemainingCandidatesList
              candidates={displayedRemaining}
              pollOpen={poll.settings.isOpen}
              onSelectCandidate={handleOpenCandidate}
              onVoteCandidate={(c) => setVoteCandidate(c)}
            />
          </>
        )}

        {/* Poll Info, Methodology & Transparency Disclosure (Below Candidates) */}
        <section
          aria-label="Poll Information, Methodology and Disclaimer"
          className="mt-10 pt-6 border-t border-[#C7C7C7]/25 space-y-3 text-xs text-[#C7C7C7]/85 leading-relaxed"
        >
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[#C7C7C7]/90 tabular-nums">
            <span className="font-semibold text-[#C7C7C7]">
              {poll.settings.isOpen ? 'Poll Open' : 'Poll Closed'}
            </span>
            <span aria-hidden="true" className="text-[#C7C7C7]/50">
              ·
            </span>
            <span>
              {poll.totalVotes.toLocaleString('en-IN')}{' '}
              {poll.totalVotes === 1 ? 'Total Vote' : 'Total Votes'}
            </span>
            <span aria-hidden="true" className="text-[#C7C7C7]/50">
              ·
            </span>
            <span className="whitespace-nowrap">Updated {formattedUpdated}</span>
          </div>

          {poll.totalSeededVotes > 0 && (
            <p data-testid="seeded-votes-disclosure">
              Includes {poll.totalSeededVotes.toLocaleString('en-IN')} initial
              sample/seeded baseline votes (not verified public votes) alongside{' '}
              {poll.totalVerifiedVotes.toLocaleString('en-IN')} verified public{' '}
              {poll.totalVerifiedVotes === 1 ? 'vote' : 'votes'} from the
              database.
            </p>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="max-w-3xl text-[#C7C7C7]/85">
              Unofficial Uttar Pradesh 2027 public opinion poll — not an
              election prediction, official survey, or party nomination list.
              Percentages are calculated dynamically from database totals
              (Candidate Votes / Total Valid Votes × 100). One OTP-verified vote
              per mobile number or email address per poll; public totals display
              aggregated statistics only.
            </p>
            <a
              href="/privacy"
              onClick={(e) => {
                e.preventDefault();
                navigate('/privacy');
              }}
              className="underline underline-offset-4 text-[#C7C7C7]/95 hover:text-[#C7C7C7] whitespace-nowrap shrink-0"
            >
              How contact details are protected
            </a>
          </div>
        </section>

        {/* Bottom Horizontal Banner Advertisement Placement */}
        <AdBannerSlot placement="bottom" />
      </div>
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#252525] text-[#C7C7C7]">
      <TopBar currentRoute={route} onNavigate={(r) => navigate(r)} />

      <main className="flex-1">
        {route === '/about' ? (
          <AboutPage candidates={poll?.candidates ?? []} />
        ) : route === '/contact' ? (
          <ContactPage />
        ) : route === '/privacy' ? (
          <PrivacyPolicyPage />
        ) : route === '/terms' ? (
          <TermsPage />
        ) : route === '/admin' ? (
          <AdminDashboard onPollChanged={(updated) => setPoll(updated)} />
        ) : (
          renderHomePage()
        )}
      </main>

      <footer className="border-t border-[#C7C7C7]/25 py-6 px-4 sm:px-6 text-xs text-[#C7C7C7]/80">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-center sm:text-left">
            Who Should Lead Uttar Pradesh? · Unofficial Uttar Pradesh 2027 Public
            Opinion Poll
          </div>
          <div className="flex flex-wrap items-center justify-center gap-5">
            <a
              href="/about"
              onClick={(e) => {
                e.preventDefault();
                navigate('/about');
              }}
              className="hover:text-[#C7C7C7]"
            >
              About Us
            </a>
            <a
              href="/contact"
              onClick={(e) => {
                e.preventDefault();
                navigate('/contact');
              }}
              className="hover:text-[#C7C7C7]"
            >
              Contact Us
            </a>
            <a
              href="/privacy"
              onClick={(e) => {
                e.preventDefault();
                navigate('/privacy');
              }}
              className="hover:text-[#C7C7C7]"
            >
              Privacy Policy
            </a>
            <a
              href="/terms"
              onClick={(e) => {
                e.preventDefault();
                navigate('/terms');
              }}
              className="hover:text-[#C7C7C7]"
            >
              Terms &amp; Conditions
            </a>
            <a
              href="/admin"
              onClick={(e) => {
                e.preventDefault();
                navigate('/admin');
              }}
              className="hover:text-[#C7C7C7]"
            >
              Admin
            </a>
          </div>
        </div>
      </footer>

      <CandidateProfileModal
        candidate={activeProfileCandidate}
        pollOpen={poll?.settings.isOpen ?? true}
        onClose={handleCloseCandidate}
        onVote={(c) => setVoteCandidate(c)}
        onShareCandidate={(c) => {
          setShareFocusedCandidate(c);
          setShareOpen(true);
        }}
      />

      <VoteModal
        candidate={voteCandidate}
        pollId={poll?.settings.pollId ?? DEFAULT_POLL_ID}
        onClose={() => setVoteCandidate(null)}
      />

      <ShareModal
        open={shareOpen}
        topThree={poll?.topThree ?? []}
        totalVotes={poll?.totalVotes ?? 0}
        focusedCandidate={shareFocusedCandidate}
        onClose={() => setShareOpen(false)}
      />
    </div>
  );
}
