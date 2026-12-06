import {
  Check,
  Edit3,
  Eye,
  EyeOff,
  Lock,
  LogOut,
  Plus,
  ShieldAlert,
  Upload,
} from 'lucide-react';
import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import type { PollResponse, RankedCandidate } from '../shared/pollLogic';
import { CandidateAvatar } from './CandidateAvatar';

interface SecurityEventRow {
  id: number;
  event_type: string;
  ip_hash: string;
  details: string;
  created_at: string;
}

interface ContactMessageRow {
  id: number;
  name: string;
  email: string;
  subject: string;
  message: string;
  created_at: string;
}

interface AdminOverview {
  poll: PollResponse;
  securityEvents: SecurityEventRow[];
  contactMessages: ContactMessageRow[];
  votesLast24h: number;
}

interface AdminDashboardProps {
  onPollChanged: (poll: PollResponse) => void;
}

interface CandidateFormState {
  id?: number;
  name: string;
  party: string;
  partyShort: string;
  constituency: string;
  photoUrl: string;
  photoAttribution: string;
  shortBio: string;
  politicalBackground: string;
  previousPositionsText: string;
  achievementsText: string;
  displayOrder: number;
  isActive: boolean;
}

const EMPTY_FORM: CandidateFormState = {
  name: '',
  party: '',
  partyShort: '',
  constituency: 'Uttar Pradesh',
  photoUrl: '',
  photoAttribution: '',
  shortBio: '',
  politicalBackground: '',
  previousPositionsText: '',
  achievementsText: '',
  displayOrder: 10,
  isActive: true,
};

export function AdminDashboard({ onPollChanged }: AdminDashboardProps) {
  const [statusLoading, setStatusLoading] = useState(true);
  const [initialized, setInitialized] = useState(true);
  const [envPasscodeActive, setEnvPasscodeActive] = useState(false);

  const [token, setToken] = useState<string | null>(null);
  const [adminEmail, setAdminEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [loadingOverview, setLoadingOverview] = useState(false);
  const [activeTab, setActiveTab] = useState<'candidates' | 'settings' | 'security'>('candidates');
  const [actionBanner, setActionBanner] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // Candidate editor state
  const [editorOpen, setEditorOpen] = useState(false);
  const [formState, setFormState] = useState<CandidateFormState>(EMPTY_FORM);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [savingCandidate, setSavingCandidate] = useState(false);

  // Poll settings state
  const [settingsTitle, setSettingsTitle] = useState('');
  const [settingsSubtitle, setSettingsSubtitle] = useState('');
  const [settingsOpen, setSettingsOpen] = useState(true);
  const [settingsMaxIp, setSettingsMaxIp] = useState(10);
  const [savingSettings, setSavingSettings] = useState(false);

  const loadStatus = useCallback(async () => {
    setStatusLoading(true);
    try {
      const res = await fetch('/api/admin/status');
      const data = (await res.json()) as {
        initialized: boolean;
        envPasscodeActive: boolean;
      };
      setInitialized(data.initialized);
      setEnvPasscodeActive(data.envPasscodeActive);
    } catch {
      setAuthError('Unable to check admin status.');
    } finally {
      setStatusLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  const fetchOverview = useCallback(
    async (authToken: string) => {
      setLoadingOverview(true);
      setActionError(null);
      try {
        const res = await fetch('/api/admin/overview', {
          headers: { Authorization: `Bearer ${authToken}` },
        });
        if (res.status === 401) {
          setToken(null);
          setOverview(null);
          setAuthError('Admin session expired. Please sign in again.');
          return;
        }
        const data = (await res.json()) as AdminOverview;
        setOverview(data);
        setSettingsTitle(data.poll.settings.title);
        setSettingsSubtitle(data.poll.settings.subtitle);
        setSettingsOpen(data.poll.settings.isOpen);
        setSettingsMaxIp(data.poll.settings.maxVotesPerIpHour);
      } catch {
        setActionError('Could not load admin dashboard overview.');
      } finally {
        setLoadingOverview(false);
      }
    },
    [],
  );

  const syncPublicPoll = async () => {
    try {
      const res = await fetch('/api/poll');
      if (res.ok) {
        const publicData = (await res.json()) as PollResponse;
        onPollChanged(publicData);
      }
    } catch {
      // ignore background sync failure
    }
  };

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSubmitting(true);

    const endpoint = initialized ? '/api/admin/login' : '/api/admin/setup';
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: adminEmail, password }),
      });
      const data = (await res.json()) as {
        error?: string;
        token?: string;
        email?: string;
      };
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'Authentication failed.');
        return;
      }
      setToken(data.token);
      setAdminEmail(data.email || adminEmail);
      setPassword('');
      setInitialized(true);
      await fetchOverview(data.token);
    } catch {
      setAuthError('Network error during authentication.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const openNewCandidateEditor = () => {
    setFormState(EMPTY_FORM);
    setEditorOpen(true);
    setActionError(null);
  };

  const openEditCandidateEditor = (c: RankedCandidate) => {
    setFormState({
      id: c.id,
      name: c.name,
      party: c.party,
      partyShort: c.partyShort,
      constituency: c.constituency,
      photoUrl: c.photoUrl,
      photoAttribution: c.photoAttribution,
      shortBio: c.shortBio,
      politicalBackground: c.politicalBackground,
      previousPositionsText: c.previousPositions.join('\n'),
      achievementsText: c.achievements.join('\n'),
      displayOrder: c.displayOrder,
      isActive: c.isActive,
    });
    setEditorOpen(true);
    setActionError(null);
  };

  const handlePhotoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !token) return;
    setUploadingPhoto(true);
    setActionError(null);

    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await fetch('/api/admin/upload', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ dataUrl: reader.result }),
        });
        const data = (await res.json()) as { error?: string; url?: string };
        if (!res.ok || !data.url) {
          setActionError(data.error || 'Image upload failed.');
          return;
        }
        setFormState((prev) => ({
          ...prev,
          photoUrl: data.url!,
          photoAttribution: prev.photoAttribution || 'Uploaded by Administrator',
        }));
      } catch {
        setActionError('Network error uploading photo.');
      } finally {
        setUploadingPhoto(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveCandidate = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setSavingCandidate(true);
    setActionError(null);
    setActionBanner(null);

    const payload = {
      name: formState.name,
      party: formState.party,
      partyShort: formState.partyShort,
      constituency: formState.constituency,
      photoUrl: formState.photoUrl,
      photoAttribution: formState.photoAttribution,
      shortBio: formState.shortBio,
      politicalBackground: formState.politicalBackground,
      previousPositions: formState.previousPositionsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      achievements: formState.achievementsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      displayOrder: Number(formState.displayOrder) || 50,
      isActive: formState.isActive,
    };

    try {
      const url = formState.id
        ? `/api/admin/candidates/${formState.id}`
        : '/api/admin/candidates';
      const method = formState.id ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setActionError(data.error || 'Failed to save candidate.');
        return;
      }

      setEditorOpen(false);
      setActionBanner(
        formState.id ? `Updated ${formState.name}.` : `Added ${formState.name}.`,
      );
      await fetchOverview(token);
      await syncPublicPoll();
    } catch {
      setActionError('Network error saving candidate.');
    } finally {
      setSavingCandidate(false);
    }
  };

  const handleToggleCandidate = async (c: RankedCandidate) => {
    if (!token) return;
    setActionError(null);
    setActionBanner(null);
    try {
      const res = await fetch(`/api/admin/candidates/${c.id}/toggle`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        setActionError(data.error || 'Unable to update visibility.');
        return;
      }
      setActionBanner(
        `${c.name} is now ${c.isActive ? 'hidden from' : 'visible on'} the public poll.`,
      );
      await fetchOverview(token);
      await syncPublicPoll();
    } catch {
      setActionError('Network error toggling candidate visibility.');
    }
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setSavingSettings(true);
    setActionError(null);
    setActionBanner(null);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: settingsTitle,
          subtitle: settingsSubtitle,
          isOpen: settingsOpen,
          maxVotesPerIpHour: settingsMaxIp,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setActionError(data.error || 'Unable to update poll settings.');
        return;
      }
      setActionBanner(
        `Poll settings saved. Voting is now ${settingsOpen ? 'Open' : 'Closed'}.`,
      );
      await fetchOverview(token);
      await syncPublicPoll();
    } catch {
      setActionError('Network error saving settings.');
    } finally {
      setSavingSettings(false);
    }
  };

  if (statusLoading) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center text-sm text-[#A6A9AD]/70">
        Checking administrator access...
      </div>
    );
  }

  if (!token) {
    return (
      <section className="max-w-md mx-auto px-4 sm:px-6 py-12 sm:py-16">
        <div className="border border-[#A6A9AD]/25 rounded-lg p-6 sm:p-8 bg-[#0B0B0D]">
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-[#A6A9AD]/70">
            <Lock className="w-4 h-4" aria-hidden="true" />
            <span>
              {initialized ? 'Administrator Sign In' : 'First-Run Admin Setup'}
            </span>
          </div>

          <h1 className="mt-2 font-display text-2xl sm:text-3xl font-semibold text-[#A6A9AD]">
            {initialized ? 'Admin Dashboard' : 'Claim Admin Access'}
          </h1>

          <p className="mt-2 text-xs sm:text-sm text-[#A6A9AD]/75 leading-relaxed">
            {initialized
              ? 'Authorized Uttar Pradesh 2027 poll administrators only.'
              : 'No ADMIN_PASSCODE secret or administrator account is set yet. Create the initial administrator credentials to lock and manage this poll.'}
          </p>

          {authError && (
            <div
              role="alert"
              className="mt-4 p-3 rounded-md border border-[#A6A9AD]/45 bg-[#A6A9AD]/10 text-xs sm:text-sm text-[#A6A9AD]"
            >
              {authError}
            </div>
          )}

          <form onSubmit={handleAuthSubmit} className="mt-6 space-y-4">
            {!envPasscodeActive && (
              <div>
                <label
                  htmlFor="admin-email"
                  className="block text-xs font-mono uppercase tracking-wider text-[#A6A9AD]/75 mb-1.5"
                >
                  Administrator Email
                </label>
                <input
                  id="admin-email"
                  type="email"
                  required
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  placeholder="admin@example.com"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-md bg-[#0B0B0D] border border-[#A6A9AD]/30 text-[#A6A9AD] text-sm focus:border-[#A6A9AD]"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="admin-password"
                className="block text-xs font-mono uppercase tracking-wider text-[#A6A9AD]/75 mb-1.5"
              >
                {envPasscodeActive ? 'Admin Passcode' : 'Password (min 8 chars)'}
              </label>
              <input
                id="admin-password"
                type="password"
                required
                minLength={envPasscodeActive ? 1 : 8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-md bg-[#0B0B0D] border border-[#A6A9AD]/30 text-[#A6A9AD] text-sm focus:border-[#A6A9AD]"
              />
            </div>

            <button
              type="submit"
              disabled={authSubmitting}
              className="w-full min-h-[44px] px-5 py-2.5 rounded-md bg-[#A6A9AD] text-[#0B0B0D] text-sm font-semibold hover:bg-[#A6A9AD]/90 disabled:opacity-50 transition-colors cursor-pointer"
            >
              {authSubmitting
                ? 'Verifying...'
                : initialized
                  ? 'Sign In to Dashboard'
                  : 'Create Admin Account'}
            </button>
          </form>
        </div>
      </section>
    );
  }

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[#A6A9AD]/15">
        <div>
          <div className="font-mono text-xs uppercase tracking-widest text-[#A6A9AD]/65">
            Signed in as {adminEmail}
          </div>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-[#A6A9AD]">
            UP 2027 Poll Administration
          </h1>
        </div>

        <button
          type="button"
          onClick={() => {
            setToken(null);
            setOverview(null);
          }}
          className="min-h-[40px] px-4 py-2 rounded-md border border-[#A6A9AD]/30 text-xs sm:text-sm text-[#A6A9AD] hover:border-[#A6A9AD] inline-flex items-center gap-2 cursor-pointer"
        >
          <LogOut className="w-4 h-4" aria-hidden="true" />
          <span>Sign Out</span>
        </button>
      </div>

      {/* KPI Summary Strip */}
      {overview && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-lg border border-[#A6A9AD]/20 bg-[#A6A9AD]/[0.03]">
            <div className="text-xs font-mono uppercase text-[#A6A9AD]/65">
              Total Valid Votes
            </div>
            <div className="mt-1 text-2xl font-mono font-semibold text-[#A6A9AD] tabular-nums">
              {overview.poll.totalVotes.toLocaleString('en-IN')}
            </div>
          </div>

          <div className="p-4 rounded-lg border border-[#A6A9AD]/20 bg-[#A6A9AD]/[0.03]">
            <div className="text-xs font-mono uppercase text-[#A6A9AD]/65">
              Votes (Last 24h)
            </div>
            <div className="mt-1 text-2xl font-mono font-semibold text-[#A6A9AD] tabular-nums">
              {overview.votesLast24h.toLocaleString('en-IN')}
            </div>
          </div>

          <div className="p-4 rounded-lg border border-[#A6A9AD]/20 bg-[#A6A9AD]/[0.03]">
            <div className="text-xs font-mono uppercase text-[#A6A9AD]/65">
              Poll Status
            </div>
            <div className="mt-1 text-2xl font-display font-semibold text-[#A6A9AD]">
              {overview.poll.settings.isOpen ? 'Open' : 'Closed'}
            </div>
          </div>

          <div className="p-4 rounded-lg border border-[#A6A9AD]/20 bg-[#A6A9AD]/[0.03]">
            <div className="text-xs font-mono uppercase text-[#A6A9AD]/65">
              Security Alerts
            </div>
            <div className="mt-1 text-2xl font-mono font-semibold text-[#A6A9AD] tabular-nums">
              {overview.securityEvents.length}
            </div>
          </div>
        </div>
      )}

      {actionBanner && (
        <div className="p-3.5 rounded-md border border-[#A6A9AD]/40 bg-[#A6A9AD]/10 text-sm text-[#A6A9AD] flex items-center gap-2">
          <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{actionBanner}</span>
        </div>
      )}

      {actionError && (
        <div
          role="alert"
          className="p-3.5 rounded-md border border-[#A6A9AD]/55 bg-[#A6A9AD]/15 text-sm text-[#A6A9AD]"
        >
          {actionError}
        </div>
      )}

      {/* Segmented Navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex p-1 rounded-md border border-[#A6A9AD]/20 bg-[#A6A9AD]/[0.03]">
          {(
            [
              ['candidates', 'Candidates'],
              ['settings', 'Poll Settings'],
              ['security', 'Security & Inbox'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`px-4 py-2 rounded text-xs sm:text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === id
                  ? 'bg-[#A6A9AD] text-[#0B0B0D] font-semibold'
                  : 'text-[#A6A9AD]/75 hover:text-[#A6A9AD]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {activeTab === 'candidates' && (
          <button
            type="button"
            onClick={openNewCandidateEditor}
            className="min-h-[42px] px-4 py-2 rounded-md bg-[#A6A9AD] text-[#0B0B0D] text-xs sm:text-sm font-semibold hover:bg-[#A6A9AD]/90 inline-flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Add Candidate</span>
          </button>
        )}
      </div>

      {loadingOverview && !overview ? (
        <div className="py-12 text-center text-sm text-[#A6A9AD]/65">
          Loading poll administration data...
        </div>
      ) : null}

      {/* Tab 1: Candidates */}
      {overview && activeTab === 'candidates' && (
        <div className="space-y-6">
          {editorOpen && (
            <form
              onSubmit={handleSaveCandidate}
              className="p-5 sm:p-6 rounded-lg border border-[#A6A9AD]/30 bg-[#A6A9AD]/[0.03] space-y-4"
            >
              <div className="flex items-center justify-between pb-3 border-b border-[#A6A9AD]/15">
                <h2 className="font-display text-xl font-semibold text-[#A6A9AD]">
                  {formState.id ? `Edit ${formState.name}` : 'Add New Candidate'}
                </h2>
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  className="text-xs font-mono text-[#A6A9AD]/70 hover:text-[#A6A9AD] cursor-pointer"
                >
                  Cancel
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label
                    htmlFor="cand-name"
                    className="block text-xs font-mono uppercase text-[#A6A9AD]/75 mb-1"
                  >
                    Full Name
                  </label>
                  <input
                    id="cand-name"
                    type="text"
                    required
                    value={formState.name}
                    onChange={(e) =>
                      setFormState((p) => ({ ...p, name: e.target.value }))
                    }
                    className="w-full min-h-[42px] px-3 py-2 rounded-md bg-[#0B0B0D] border border-[#A6A9AD]/30 text-sm text-[#A6A9AD]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="cand-party"
                    className="block text-xs font-mono uppercase text-[#A6A9AD]/75 mb-1"
                  >
                    Political Party
                  </label>
                  <input
                    id="cand-party"
                    type="text"
                    required
                    value={formState.party}
                    onChange={(e) =>
                      setFormState((p) => ({ ...p, party: e.target.value }))
                    }
                    className="w-full min-h-[42px] px-3 py-2 rounded-md bg-[#0B0B0D] border border-[#A6A9AD]/30 text-sm text-[#A6A9AD]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="cand-party-short"
                    className="block text-xs font-mono uppercase text-[#A6A9AD]/75 mb-1"
                  >
                    Party Acronym
                  </label>
                  <input
                    id="cand-party-short"
                    type="text"
                    required
                    value={formState.partyShort}
                    onChange={(e) =>
                      setFormState((p) => ({ ...p, partyShort: e.target.value }))
                    }
                    className="w-full min-h-[42px] px-3 py-2 rounded-md bg-[#0B0B0D] border border-[#A6A9AD]/30 text-sm text-[#A6A9AD]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="cand-constituency"
                    className="block text-xs font-mono uppercase text-[#A6A9AD]/75 mb-1"
                  >
                    Constituency / Base
                  </label>
                  <input
                    id="cand-constituency"
                    type="text"
                    value={formState.constituency}
                    onChange={(e) =>
                      setFormState((p) => ({ ...p, constituency: e.target.value }))
                    }
                    className="w-full min-h-[42px] px-3 py-2 rounded-md bg-[#0B0B0D] border border-[#A6A9AD]/30 text-sm text-[#A6A9AD]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="cand-order"
                    className="block text-xs font-mono uppercase text-[#A6A9AD]/75 mb-1"
                  >
                    Tie-Break Order
                  </label>
                  <input
                    id="cand-order"
                    type="number"
                    min={1}
                    value={formState.displayOrder}
                    onChange={(e) =>
                      setFormState((p) => ({
                        ...p,
                        displayOrder: Number(e.target.value),
                      }))
                    }
                    className="w-full min-h-[42px] px-3 py-2 rounded-md bg-[#0B0B0D] border border-[#A6A9AD]/30 text-sm font-mono text-[#A6A9AD]"
                  />
                </div>

                <div className="flex items-end pb-2">
                  <label className="inline-flex items-center gap-2 text-sm text-[#A6A9AD] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formState.isActive}
                      onChange={(e) =>
                        setFormState((p) => ({ ...p, isActive: e.target.checked }))
                      }
                      className="w-4 h-4 accent-[#A6A9AD]"
                    />
                    <span>Visible on Public Poll</span>
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="cand-photo-url"
                    className="block text-xs font-mono uppercase text-[#A6A9AD]/75 mb-1"
                  >
                    Photograph URL or Uploaded Path
                  </label>
                  <input
                    id="cand-photo-url"
                    type="text"
                    required
                    value={formState.photoUrl}
                    onChange={(e) =>
                      setFormState((p) => ({ ...p, photoUrl: e.target.value }))
                    }
                    placeholder="/uploads/... or https://..."
                    className="w-full min-h-[42px] px-3 py-2 rounded-md bg-[#0B0B0D] border border-[#A6A9AD]/30 text-sm font-mono text-[#A6A9AD]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="cand-photo-file"
                    className="block text-xs font-mono uppercase text-[#A6A9AD]/75 mb-1"
                  >
                    Or Upload Portrait (PNG / JPEG / WebP, max 2 MB)
                  </label>
                  <label
                    htmlFor="cand-photo-file"
                    className="min-h-[42px] px-3 py-2 rounded-md border border-[#A6A9AD]/35 text-xs sm:text-sm text-[#A6A9AD] hover:border-[#A6A9AD] flex items-center gap-2 cursor-pointer"
                  >
                    <Upload className="w-4 h-4" aria-hidden="true" />
                    <span>
                      {uploadingPhoto ? 'Uploading...' : 'Select Portrait File'}
                    </span>
                  </label>
                  <input
                    id="cand-photo-file"
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={(e) => void handlePhotoUpload(e)}
                    className="sr-only"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="cand-short-bio"
                  className="block text-xs font-mono uppercase text-[#A6A9AD]/75 mb-1"
                >
                  Short Biography
                </label>
                <textarea
                  id="cand-short-bio"
                  rows={2}
                  required
                  value={formState.shortBio}
                  onChange={(e) =>
                    setFormState((p) => ({ ...p, shortBio: e.target.value }))
                  }
                  className="w-full px-3 py-2 rounded-md bg-[#0B0B0D] border border-[#A6A9AD]/30 text-sm text-[#A6A9AD]"
                />
              </div>

              <div>
                <label
                  htmlFor="cand-background"
                  className="block text-xs font-mono uppercase text-[#A6A9AD]/75 mb-1"
                >
                  Political Background
                </label>
                <textarea
                  id="cand-background"
                  rows={3}
                  required
                  value={formState.politicalBackground}
                  onChange={(e) =>
                    setFormState((p) => ({
                      ...p,
                      politicalBackground: e.target.value,
                    }))
                  }
                  className="w-full px-3 py-2 rounded-md bg-[#0B0B0D] border border-[#A6A9AD]/30 text-sm text-[#A6A9AD]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="cand-positions"
                    className="block text-xs font-mono uppercase text-[#A6A9AD]/75 mb-1"
                  >
                    Previous Political Positions (one per line)
                  </label>
                  <textarea
                    id="cand-positions"
                    rows={4}
                    value={formState.previousPositionsText}
                    onChange={(e) =>
                      setFormState((p) => ({
                        ...p,
                        previousPositionsText: e.target.value,
                      }))
                    }
                    className="w-full px-3 py-2 rounded-md bg-[#0B0B0D] border border-[#A6A9AD]/30 text-sm text-[#A6A9AD]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="cand-achievements"
                    className="block text-xs font-mono uppercase text-[#A6A9AD]/75 mb-1"
                  >
                    Verified Public Record (one per line)
                  </label>
                  <textarea
                    id="cand-achievements"
                    rows={4}
                    value={formState.achievementsText}
                    onChange={(e) =>
                      setFormState((p) => ({
                        ...p,
                        achievementsText: e.target.value,
                      }))
                    }
                    className="w-full px-3 py-2 rounded-md bg-[#0B0B0D] border border-[#A6A9AD]/30 text-sm text-[#A6A9AD]"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  className="min-h-[42px] px-4 py-2 rounded-md border border-[#A6A9AD]/30 text-sm text-[#A6A9AD] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCandidate}
                  className="min-h-[42px] px-6 py-2 rounded-md bg-[#A6A9AD] text-[#0B0B0D] text-sm font-semibold hover:bg-[#A6A9AD]/90 cursor-pointer"
                >
                  {savingCandidate ? 'Saving...' : 'Save Candidate'}
                </button>
              </div>
            </form>
          )}

          {/* Candidate Table */}
          <div className="overflow-x-auto border border-[#A6A9AD]/20 rounded-lg">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#A6A9AD]/15 text-xs font-mono uppercase text-[#A6A9AD]/65">
                  <th className="py-3 px-4">Candidate</th>
                  <th className="py-3 px-4">Party</th>
                  <th className="py-3 px-4 text-right">Votes</th>
                  <th className="py-3 px-4 text-right">Share</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#A6A9AD]/12">
                {overview.poll.candidates.map((c) => (
                  <tr key={c.id} className="hover:bg-[#A6A9AD]/[0.02]">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <CandidateAvatar
                          src={c.photoUrl}
                          name={c.name}
                          sizeClass="w-10 h-10"
                        />
                        <span className="font-medium text-[#A6A9AD]">{c.name}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-[#A6A9AD]/75">{c.party}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">
                      {c.votes.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">
                      {c.percentage.toFixed(1)}%
                    </td>
                    <td className="py-3 px-4 text-xs font-mono uppercase">
                      {c.isActive ? 'Active' : 'Hidden'}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditCandidateEditor(c)}
                          aria-label={`Edit ${c.name}`}
                          className="p-2 rounded border border-[#A6A9AD]/25 text-[#A6A9AD] hover:border-[#A6A9AD] cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleToggleCandidate(c)}
                          aria-label={
                            c.isActive ? `Deactivate ${c.name}` : `Activate ${c.name}`
                          }
                          className="p-2 rounded border border-[#A6A9AD]/25 text-[#A6A9AD] hover:border-[#A6A9AD] cursor-pointer"
                        >
                          {c.isActive ? (
                            <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                          ) : (
                            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Poll Settings */}
      {overview && activeTab === 'settings' && (
        <form
          onSubmit={handleSaveSettings}
          className="max-w-2xl p-6 rounded-lg border border-[#A6A9AD]/20 bg-[#A6A9AD]/[0.03] space-y-5"
        >
          <div className="pb-3 border-b border-[#A6A9AD]/15">
            <h2 className="font-display text-xl font-semibold text-[#A6A9AD]">
              Poll Configuration &amp; Status
            </h2>
          </div>

          <div>
            <label
              htmlFor="poll-title-input"
              className="block text-xs font-mono uppercase text-[#A6A9AD]/75 mb-1.5"
            >
              Homepage Heading
            </label>
            <input
              id="poll-title-input"
              type="text"
              required
              value={settingsTitle}
              onChange={(e) => setSettingsTitle(e.target.value)}
              className="w-full min-h-[42px] px-3.5 py-2 rounded-md bg-[#0B0B0D] border border-[#A6A9AD]/30 text-sm text-[#A6A9AD]"
            />
          </div>

          <div>
            <label
              htmlFor="poll-subtitle-input"
              className="block text-xs font-mono uppercase text-[#A6A9AD]/75 mb-1.5"
            >
              Homepage Subtitle
            </label>
            <input
              id="poll-subtitle-input"
              type="text"
              required
              value={settingsSubtitle}
              onChange={(e) => setSettingsSubtitle(e.target.value)}
              className="w-full min-h-[42px] px-3.5 py-2 rounded-md bg-[#0B0B0D] border border-[#A6A9AD]/30 text-sm text-[#A6A9AD]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="poll-ip-limit"
                className="block text-xs font-mono uppercase text-[#A6A9AD]/75 mb-1.5"
              >
                Max Votes Per IP / Hour
              </label>
              <input
                id="poll-ip-limit"
                type="number"
                min={1}
                max={100}
                value={settingsMaxIp}
                onChange={(e) => setSettingsMaxIp(Number(e.target.value))}
                className="w-full min-h-[42px] px-3.5 py-2 rounded-md bg-[#0B0B0D] border border-[#A6A9AD]/30 text-sm font-mono text-[#A6A9AD]"
              />
            </div>

            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2.5 text-sm text-[#A6A9AD] cursor-pointer">
                <input
                  type="checkbox"
                  checked={settingsOpen}
                  onChange={(e) => setSettingsOpen(e.target.checked)}
                  className="w-4 h-4 accent-[#A6A9AD]"
                />
                <span>Voting Open to Public</span>
              </label>
            </div>
          </div>

          <div className="p-3.5 rounded-md border border-[#A6A9AD]/20 text-xs text-[#A6A9AD]/75 leading-relaxed">
            <strong>SMS Gateway Status:</strong>{' '}
            {overview.poll.smsConfigured
              ? 'Live SMS webhook configured via environment variables.'
              : 'Not configured (SMS_WEBHOOK_URL and SMS_API_KEY are unset). Mobile OTP verification currently issues transparent preview codes.'}
          </div>

          <button
            type="submit"
            disabled={savingSettings}
            className="min-h-[44px] px-6 py-2.5 rounded-md bg-[#A6A9AD] text-[#0B0B0D] text-sm font-semibold hover:bg-[#A6A9AD]/90 cursor-pointer"
          >
            {savingSettings ? 'Saving Settings...' : 'Save Poll Settings'}
          </button>
        </form>
      )}

      {/* Tab 3: Security Events & Contact Inbox */}
      {overview && activeTab === 'security' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="border border-[#A6A9AD]/20 rounded-lg p-5 space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-[#A6A9AD]/15">
              <ShieldAlert className="w-4 h-4 text-[#A6A9AD]" aria-hidden="true" />
              <h2 className="font-display text-lg font-semibold text-[#A6A9AD]">
                Suspicious Activity &amp; Blocked Attempts
              </h2>
            </div>

            {overview.securityEvents.length === 0 ? (
              <p className="text-sm text-[#A6A9AD]/65">
                No suspicious voting activity recorded yet.
              </p>
            ) : (
              <ul className="divide-y divide-[#A6A9AD]/12 max-h-96 overflow-y-auto text-xs sm:text-sm">
                {overview.securityEvents.map((ev) => (
                  <li key={ev.id} className="py-3 space-y-1">
                    <div className="flex items-center justify-between gap-2 font-mono text-xs text-[#A6A9AD]">
                      <span>{ev.event_type}</span>
                      <span className="text-[#A6A9AD]/55">
                        {new Date(ev.created_at).toLocaleString('en-IN')}
                      </span>
                    </div>
                    <p className="text-[#A6A9AD]/75">{ev.details}</p>
                    <div className="font-mono text-[11px] text-[#A6A9AD]/45">
                      IP Digest: {ev.ip_hash.slice(0, 16)}...
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="border border-[#A6A9AD]/20 rounded-lg p-5 space-y-4">
            <div className="pb-3 border-b border-[#A6A9AD]/15">
              <h2 className="font-display text-lg font-semibold text-[#A6A9AD]">
                Contact Us Inbox
              </h2>
            </div>

            {overview.contactMessages.length === 0 ? (
              <p className="text-sm text-[#A6A9AD]/65">
                No visitor messages received yet.
              </p>
            ) : (
              <ul className="divide-y divide-[#A6A9AD]/12 max-h-96 overflow-y-auto text-xs sm:text-sm">
                {overview.contactMessages.map((msg) => (
                  <li key={msg.id} className="py-3 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#A6A9AD]">
                        {msg.subject}
                      </span>
                      <span className="font-mono text-xs text-[#A6A9AD]/55">
                        {new Date(msg.created_at).toLocaleDateString('en-IN')}
                      </span>
                    </div>
                    <div className="text-xs text-[#A6A9AD]/65">
                      {msg.name} · {msg.email}
                    </div>
                    <p className="text-[#A6A9AD]/80 pt-1">{msg.message}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
