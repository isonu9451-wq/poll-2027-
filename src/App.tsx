import { useCallback, useEffect, useMemo, useState } from 'react';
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
import {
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

  const fetchPoll = useCallback(async () => {
    try {
      const res = await fetch('/api/poll');
      if (!res.ok) {
        throw new Error('Failed to load live poll data.');
      }
      const data = (await res.json()) as PollResponse;
      setPoll(data);
      setError(null);
    } catch {
      setError('Unable to load Uttar Pradesh 2027 poll standings. Please retry.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchPoll();

    // Real-time SSE updates without requiring reload
    const eventSource = new EventSource('/api/poll/stream');
    eventSource.addEventListener('poll', (event) => {
      try {
        const snapshot = JSON.parse((event as MessageEvent).data) as PollResponse;
        setPoll(snapshot);
        setLoading(false);
        setError(null);
      } catch {
        // ignore malformed chunk
      }
    });

    return () => {
      eventSource.close();
    };
  }, [fetchPoll]);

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
            <div className="h-9 w-72 sm:w-96 mx-auto bg-[#A6A9AD]/10 rounded animate-pulse" />
            <div className="h-5 w-56 mx-auto bg-[#A6A9AD]/10 rounded animate-pulse" />
          </div>
          <div className="grid grid-cols-3 gap-6 items-end pt-6">
            <div className="w-36 h-36 mx-auto rounded-full bg-[#A6A9AD]/10 animate-pulse" />
            <div className="w-48 h-48 mx-auto rounded-full bg-[#A6A9AD]/15 animate-pulse" />
            <div className="w-36 h-36 mx-auto rounded-full bg-[#A6A9AD]/10 animate-pulse" />
          </div>
        </div>
      );
    }

    if (error || !poll) {
      return (
        <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
          <h1 className="font-display text-2xl font-semibold text-[#A6A9AD]">
            Unable to Load Public Poll
          </h1>
          <p className="text-sm text-[#A6A9AD]/75">{error}</p>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              void fetchPoll();
            }}
            className="min-h-[44px] px-6 py-2.5 rounded-md bg-[#A6A9AD] text-[#0B0B0D] text-sm font-semibold cursor-pointer"
          >
            Retry
          </button>
        </div>
      );
    }

    const formattedUpdated = new Date(poll.lastUpdated).toLocaleString('en-IN', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });

    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-8 sm:pt-12 pb-16">
        {/* Hero Header */}
        <section className="text-center max-w-3xl mx-auto">
          <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#A6A9AD] text-balance">
            {poll.settings.title}
          </h1>
          <p className="mt-2.5 text-sm sm:text-lg text-[#A6A9AD]/80 font-medium">
            {poll.settings.subtitle}
          </p>

          {/* Unboxed Typographic Live Poll Telemetry Strip */}
          <div className="mt-5 flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 text-xs sm:text-sm font-mono text-[#A6A9AD]/75 tabular-nums">
            <span className="inline-flex items-center gap-2.5 whitespace-nowrap">
              <span className="text-[#A6A9AD] font-semibold">
                {poll.settings.isOpen ? 'Poll Open' : 'Poll Closed'}
              </span>
              <span aria-hidden="true" className="text-[#A6A9AD]/35">
                ·
              </span>
              <span>
                {poll.totalVotes.toLocaleString('en-IN')}{' '}
                {poll.totalVotes === 1 ? 'Valid Vote' : 'Valid Votes'}
              </span>
            </span>
            <span aria-hidden="true" className="hidden sm:inline text-[#A6A9AD]/35">
              ·
            </span>
            <span className="whitespace-nowrap">Updated {formattedUpdated}</span>
          </div>
        </section>

        {/* Empty State if zero candidates exist */}
        {poll.candidates.length === 0 ? (
          <div className="mt-14 py-12 text-center border-y border-[#A6A9AD]/15">
            <h2 className="font-display text-xl text-[#A6A9AD]">
              No Active Candidates Available
            </h2>
            <p className="mt-2 text-sm text-[#A6A9AD]/70">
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

            {poll.totalVotes === 0 && (
              <p className="text-center text-xs font-mono text-[#A6A9AD]/60 pb-4">
                No verified votes recorded yet — cast the first verified vote to
                shape the live standings.
              </p>
            )}

            <RemainingCandidatesList
              candidates={displayedRemaining}
              pollOpen={poll.settings.isOpen}
              onSelectCandidate={handleOpenCandidate}
              onVoteCandidate={(c) => setVoteCandidate(c)}
            />
          </>
        )}

        {/* Concise Transparency & Disclaimer Strip */}
        <section
          aria-label="Poll Transparency and Disclaimer"
          className="mt-14 pt-6 border-t border-[#A6A9AD]/15 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-[#A6A9AD]/65 leading-relaxed"
        >
          <p className="max-w-2xl">
            Independent public-opinion poll exclusively for Uttar Pradesh 2027,
            not an official Election Commission survey or party nomination list.
            One verified mobile vote per person; shares are computed directly
            from valid database votes.
          </p>
          <a
            href="/about"
            onClick={(e) => {
              e.preventDefault();
              navigate('/about');
            }}
            className="underline underline-offset-4 text-[#A6A9AD]/85 hover:text-[#A6A9AD] whitespace-nowrap shrink-0"
          >
            How votes are verified
          </a>
        </section>
      </div>
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#0B0B0D] text-[#A6A9AD]">
      <TopBar
        currentRoute={route}
        onNavigate={(r) => navigate(r)}
        onOpenShare={() => {
          setShareFocusedCandidate(null);
          setShareOpen(true);
        }}
      />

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

      <footer className="border-t border-[#A6A9AD]/15 py-6 px-4 sm:px-6 text-xs text-[#A6A9AD]/60">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-center sm:text-left">
            Who Should Lead Uttar Pradesh? · Uttar Pradesh 2027 Public Choice
          </div>
          <div className="flex flex-wrap items-center justify-center gap-5">
            <a
              href="/about"
              onClick={(e) => {
                e.preventDefault();
                navigate('/about');
              }}
              className="hover:text-[#A6A9AD]"
            >
              About Us
            </a>
            <a
              href="/contact"
              onClick={(e) => {
                e.preventDefault();
                navigate('/contact');
              }}
              className="hover:text-[#A6A9AD]"
            >
              Contact Us
            </a>
            <a
              href="/privacy"
              onClick={(e) => {
                e.preventDefault();
                navigate('/privacy');
              }}
              className="hover:text-[#A6A9AD]"
            >
              Privacy Policy
            </a>
            <a
              href="/terms"
              onClick={(e) => {
                e.preventDefault();
                navigate('/terms');
              }}
              className="hover:text-[#A6A9AD]"
            >
              Terms &amp; Conditions
            </a>
            <a
              href="/admin"
              onClick={(e) => {
                e.preventDefault();
                navigate('/admin');
              }}
              className="hover:text-[#A6A9AD]"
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
        onClose={() => setVoteCandidate(null)}
        onVoteSuccess={(updatedPoll) => setPoll(updatedPoll)}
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
