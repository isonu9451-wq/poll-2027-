import {
  Check,
  Download,
  Edit3,
  Eye,
  EyeOff,
  Lock,
  LogOut,
  Plus,
  RefreshCw,
  Upload,
} from 'lucide-react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { auth, googleProvider } from '../lib/firebase';
import {
  fetchAdminContactMessages,
  fetchAdminVotes,
  saveCandidateInFirestore,
  savePollSettingsInFirestore,
  seedPollAndCandidatesInFirestore,
  subscribePublicPoll,
  toggleCandidateInFirestore,
  verifyAdminAccess,
  VoteUserError,
  type ContactMessageRecord,
  type SubmittedVoteRecord,
} from '../lib/pollFirestore';
import { DEFAULT_POLL_ID, type PollResponse, type RankedCandidate } from '../shared/pollLogic';
import { CandidateAvatar } from './CandidateAvatar';

interface AdminDashboardProps {
  onPollChanged?: (poll: PollResponse) => void;
}

interface CandidateFormState {
  candidateId?: string;
  numericId: number;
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
  seededSampleVotes: number;
  isActive: boolean;
}

const EMPTY_FORM: CandidateFormState = {
  numericId: 5,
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
  displayOrder: 5,
  seededSampleVotes: 0,
  isActive: true,
};

export function AdminDashboard({ onPollChanged }: AdminDashboardProps) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAuthorized, setIsAuthorized] = useState<boolean | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  const [poll, setPoll] = useState<PollResponse | null>(null);
  const [votes, setVotes] = useState<SubmittedVoteRecord[]>([]);
  const [contactMessages, setContactMessages] = useState<ContactMessageRecord[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [activeTab, setActiveTab] = useState<
    'votes' | 'candidates' | 'settings' | 'inbox'
  >('votes');
  const [actionBanner, setActionBanner] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [editorOpen, setEditorOpen] = useState(false);
  const [formState, setFormState] = useState<CandidateFormState>(EMPTY_FORM);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [savingCandidate, setSavingCandidate] = useState(false);

  const [settingsTitle, setSettingsTitle] = useState('');
  const [settingsSubtitle, setSettingsSubtitle] = useState('');
  const [settingsOpen, setSettingsOpen] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);
  const [seeding, setSeeding] = useState(false);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setIsAuthorized(null);
        setVotes([]);
        setContactMessages([]);
      }
    });
    return unsub;
  }, []);

  const loadAdminRecords = useCallback(async () => {
    setLoadingData(true);
    setActionError(null);
    try {
      const allowed = await verifyAdminAccess(DEFAULT_POLL_ID);
      setIsAuthorized(allowed);
      if (!allowed) {
        setVotes([]);
        setContactMessages([]);
        return;
      }
      const [voteRows, messageRows] = await Promise.all([
        fetchAdminVotes(DEFAULT_POLL_ID, 200),
        fetchAdminContactMessages(50),
      ]);
      setVotes(voteRows);
      setContactMessages(messageRows);
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : 'Unable to load administrator records from Firestore.',
      );
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    if (!authReady || !user) return;
    void loadAdminRecords();
  }, [authReady, user, loadAdminRecords]);

  useEffect(() => {
    if (!authReady || !user || isAuthorized !== true) return;
    const unsub = subscribePublicPoll(
      DEFAULT_POLL_ID,
      true,
      (snapshot) => {
        setPoll(snapshot);
        setSettingsTitle(snapshot.settings.title);
        setSettingsSubtitle(snapshot.settings.subtitle);
        setSettingsOpen(snapshot.settings.isOpen);
        onPollChanged?.(snapshot);
      },
      (msg) => setActionError(msg),
    );
    return unsub;
  }, [authReady, user, isAuthorized, onPollChanged]);

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'Google sign-in was cancelled or failed.',
      );
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    setActionError(null);
    setActionBanner(null);
    await signOut(auth);
  };

  const handleSeedPoll = async () => {
    setSeeding(true);
    setActionError(null);
    setActionBanner(null);
    try {
      await seedPollAndCandidatesInFirestore(DEFAULT_POLL_ID);
      setActionBanner('UP 2027 poll settings and 4 CM candidates saved to Firestore.');
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Unable to seed Firestore poll data.',
      );
    } finally {
      setSeeding(false);
    }
  };

  const openNewCandidateEditor = () => {
    const maxNumericId = (poll?.candidates ?? []).reduce(
      (max, c) => Math.max(max, c.id),
      0,
    );
    setFormState({
      ...EMPTY_FORM,
      numericId: maxNumericId + 1,
      displayOrder: (poll?.candidates.length ?? 4) + 1,
      seededSampleVotes: 0,
    });
    setEditorOpen(true);
    setActionError(null);
  };

  const openEditCandidateEditor = (c: RankedCandidate) => {
    setFormState({
      candidateId: c.docId || String(c.id),
      numericId: c.id,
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
      seededSampleVotes: c.seededVotes,
      isActive: c.isActive,
    });
    setEditorOpen(true);
    setActionError(null);
  };

  const handlePhotoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    setUploadingPhoto(true);
    setActionError(null);

    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const idToken = await user.getIdToken();
        const res = await fetch('/api/admin/upload', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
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
    setSavingCandidate(true);
    setActionError(null);
    setActionBanner(null);

    try {
      await saveCandidateInFirestore(DEFAULT_POLL_ID, {
        candidateId: formState.candidateId,
        numericId: formState.numericId,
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
        displayOrder: formState.displayOrder,
        seededSampleVotes: formState.seededSampleVotes,
        isActive: formState.isActive,
      });

      setEditorOpen(false);
      setActionBanner(
        formState.candidateId
          ? `Updated ${formState.name}.`
          : `Added ${formState.name}.`,
      );
    } catch (err) {
      if (err instanceof VoteUserError) {
        setActionError(err.message);
      } else {
        setActionError('Failed to save candidate to Firestore.');
      }
    } finally {
      setSavingCandidate(false);
    }
  };

  const handleToggleCandidate = async (c: RankedCandidate) => {
    setActionError(null);
    setActionBanner(null);
    try {
      await toggleCandidateInFirestore(DEFAULT_POLL_ID, c);
      setActionBanner(
        `${c.name} is now ${c.isActive ? 'hidden from' : 'visible on'} the public poll.`,
      );
    } catch {
      setActionError('Unable to update candidate visibility.');
    }
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setActionError(null);
    setActionBanner(null);
    try {
      await savePollSettingsInFirestore(DEFAULT_POLL_ID, {
        title: settingsTitle,
        subtitle: settingsSubtitle,
        isOpen: settingsOpen,
      });
      setActionBanner(
        `Poll settings saved. Voting is now ${settingsOpen ? 'Open' : 'Closed'}.`,
      );
    } catch (err) {
      if (err instanceof VoteUserError) {
        setActionError(err.message);
      } else {
        setActionError('Unable to update poll settings.');
      }
    } finally {
      setSavingSettings(false);
    }
  };

  const handleExportVotesCsv = () => {
    const header =
      'contact_type,contact_value,otp_verified,candidate_id,candidate_name,poll_id,submitted_at\n';
    const lines = votes.map((v) =>
      [
        v.contactType,
        `"${v.contactValue.replace(/"/g, '""')}"`,
        v.otpVerified ? 'true' : 'false',
        v.candidateId,
        `"${v.candidateName.replace(/"/g, '""')}"`,
        v.pollId,
        v.submittedAt,
      ].join(','),
    );
    const blob = new Blob([header + lines.join('\n')], {
      type: 'text/csv;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${DEFAULT_POLL_ID}-verified-votes.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!authReady) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center text-sm text-[#C7C7C7]/85">
        Checking administrator authentication...
      </div>
    );
  }

  if (!user) {
    return (
      <section className="max-w-md mx-auto px-4 sm:px-6 py-12 sm:py-16">
        <div className="border border-[#C7C7C7]/35 rounded-lg p-6 sm:p-8 bg-[#252525] space-y-5">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-[#C7C7C7]/85">
              <Lock className="w-4 h-4" aria-hidden="true" />
              <span>Protected Administrator Portal</span>
            </div>
            <h1 className="mt-2 font-display text-2xl sm:text-3xl font-semibold text-[#C7C7C7]">
              Admin Dashboard
            </h1>
            <p className="mt-2 text-xs sm:text-sm text-[#C7C7C7]/85 leading-relaxed">
              Sign in with an authorized administrator Google account to review
              OTP-verified vote records, manage the 4 UP CM candidates, and
              update poll status.
            </p>
          </div>

          {authError && (
            <div
              role="alert"
              className="p-3 rounded-md border border-[#C7C7C7]/55 bg-[#C7C7C7]/12 text-xs sm:text-sm text-[#C7C7C7]"
            >
              {authError}
            </div>
          )}

          <button
            type="button"
            onClick={() => void handleGoogleSignIn()}
            disabled={signingIn}
            className="w-full min-h-[44px] px-5 py-2.5 rounded-md bg-[#C7C7C7] text-[#252525] text-sm font-semibold hover:bg-[#C7C7C7]/90 disabled:opacity-50 transition-colors cursor-pointer"
          >
            {signingIn ? 'Signing In...' : 'Sign In with Google'}
          </button>
        </div>
      </section>
    );
  }

  if (isAuthorized === false) {
    return (
      <section className="max-w-md mx-auto px-4 sm:px-6 py-12 sm:py-16">
        <div className="border border-[#C7C7C7]/35 rounded-lg p-6 sm:p-8 bg-[#252525] space-y-4">
          <div className="text-xs font-mono uppercase tracking-widest text-[#C7C7C7]/85">
            Access Restricted
          </div>
          <h1 className="font-display text-2xl font-semibold text-[#C7C7C7]">
            Administrator Permission Required
          </h1>
          <p className="text-sm text-[#C7C7C7]/85 leading-relaxed">
            Signed in as <span className="font-mono text-[#C7C7C7]">{user.email}</span>.
            This account is not authorized to read protected voter records or
            manage the Uttar Pradesh 2027 poll.
          </p>
          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="w-full min-h-[44px] px-5 py-2.5 rounded-md border border-[#C7C7C7]/45 text-sm font-semibold text-[#C7C7C7] hover:border-[#C7C7C7] cursor-pointer"
          >
            Sign Out
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[#C7C7C7]/25">
        <div>
          <div className="font-mono text-xs uppercase tracking-widest text-[#C7C7C7]/80">
            Signed in as {user.email}
          </div>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-[#C7C7C7]">
            UP 2027 Poll Administration
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => void loadAdminRecords()}
            disabled={loadingData}
            className="min-h-[40px] px-3.5 py-2 rounded-md border border-[#C7C7C7]/40 text-xs sm:text-sm text-[#C7C7C7] hover:border-[#C7C7C7] inline-flex items-center gap-2 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="min-h-[40px] px-4 py-2 rounded-md border border-[#C7C7C7]/40 text-xs sm:text-sm text-[#C7C7C7] hover:border-[#C7C7C7] inline-flex items-center gap-2 cursor-pointer"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* Firestore Seed Prompt when candidates aren't stored as docs yet */}
      {poll && !poll.seededInFirestore && (
        <div className="p-4 rounded-lg border border-[#C7C7C7]/40 bg-[#C7C7C7]/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-xs sm:text-sm text-[#C7C7C7]/90">
            Default 4 Uttar Pradesh CM candidates are active. Persist the poll
            configuration and 4 CM candidate profiles into Firestore to customize
            or toggle candidates.
          </p>
          <button
            type="button"
            onClick={() => void handleSeedPoll()}
            disabled={seeding}
            className="min-h-[40px] px-4 py-2 rounded-md bg-[#C7C7C7] text-[#252525] text-xs sm:text-sm font-semibold whitespace-nowrap cursor-pointer"
          >
            {seeding ? 'Initializing...' : 'Initialize 4 CM Candidates in Firestore'}
          </button>
        </div>
      )}

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-lg border border-[#C7C7C7]/30 bg-[#C7C7C7]/[0.05]">
          <div className="text-xs font-mono uppercase text-[#C7C7C7]/80">
            Genuine Verified Votes
          </div>
          <div
            data-testid="admin-verified-votes-kpi"
            className="mt-1 text-2xl font-mono font-semibold text-[#C7C7C7] tabular-nums"
          >
            {(poll?.totalVerifiedVotes ?? 0).toLocaleString('en-IN')}
          </div>
          <div className="mt-1 text-[11px] font-mono text-[#C7C7C7]/75">
            {votes.length.toLocaleString('en-IN')} contact records
          </div>
        </div>

        <div className="p-4 rounded-lg border border-[#C7C7C7]/30 bg-[#C7C7C7]/[0.05]">
          <div className="text-xs font-mono uppercase text-[#C7C7C7]/80">
            Seeded Sample Votes
          </div>
          <div
            data-testid="admin-seeded-votes-kpi"
            className="mt-1 text-2xl font-mono font-semibold text-[#C7C7C7] tabular-nums"
          >
            {(poll?.totalSeededVotes ?? 0).toLocaleString('en-IN')}
          </div>
          <div className="mt-1 text-[11px] font-mono text-[#C7C7C7]/75">
            Initial testing baseline
          </div>
        </div>

        <div className="p-4 rounded-lg border border-[#C7C7C7]/30 bg-[#C7C7C7]/[0.05]">
          <div className="text-xs font-mono uppercase text-[#C7C7C7]/80">
            Displayed Total Votes
          </div>
          <div className="mt-1 text-2xl font-mono font-semibold text-[#C7C7C7] tabular-nums">
            {(poll?.totalVotes ?? 0).toLocaleString('en-IN')}
          </div>
          <div className="mt-1 text-[11px] font-mono text-[#C7C7C7]/75">
            Seeded + Genuine Verified
          </div>
        </div>

        <div className="p-4 rounded-lg border border-[#C7C7C7]/30 bg-[#C7C7C7]/[0.05]">
          <div className="text-xs font-mono uppercase text-[#C7C7C7]/80">
            Poll Status
          </div>
          <div className="mt-1 text-2xl font-display font-semibold text-[#C7C7C7]">
            {poll?.settings.isOpen ?? true ? 'Open' : 'Closed'}
          </div>
          <div className="mt-1 text-[11px] font-mono text-[#C7C7C7]/75">
            {contactMessages.length} inbox{' '}
            {contactMessages.length === 1 ? 'message' : 'messages'}
          </div>
        </div>
      </div>

      {actionBanner && (
        <div className="p-3.5 rounded-md border border-[#C7C7C7]/50 bg-[#C7C7C7]/12 text-sm text-[#C7C7C7] flex items-center gap-2">
          <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{actionBanner}</span>
        </div>
      )}

      {actionError && (
        <div
          role="alert"
          className="p-3.5 rounded-md border border-[#C7C7C7]/60 bg-[#C7C7C7]/15 text-sm text-[#C7C7C7]"
        >
          {actionError}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex flex-wrap p-1 rounded-md border border-[#C7C7C7]/30 bg-[#C7C7C7]/[0.05]">
          {(
            [
              ['votes', 'Submitted Votes'],
              ['candidates', 'CM Candidates'],
              ['settings', 'Poll Settings'],
              ['inbox', 'Inbox'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`px-4 py-2 rounded text-xs sm:text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === id
                  ? 'bg-[#C7C7C7] text-[#252525] font-semibold'
                  : 'text-[#C7C7C7]/85 hover:text-[#C7C7C7]'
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
            className="min-h-[42px] px-4 py-2 rounded-md bg-[#C7C7C7] text-[#252525] text-xs sm:text-sm font-semibold hover:bg-[#C7C7C7]/90 inline-flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Add Candidate</span>
          </button>
        )}

        {activeTab === 'votes' && votes.length > 0 && (
          <button
            type="button"
            onClick={handleExportVotesCsv}
            className="min-h-[42px] px-4 py-2 rounded-md border border-[#C7C7C7]/45 text-xs sm:text-sm font-medium text-[#C7C7C7] hover:border-[#C7C7C7] inline-flex items-center gap-2 cursor-pointer"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Export CSV</span>
          </button>
        )}
      </div>

      {/* Tab 1: Protected Verified Contacts & Votes */}
      {activeTab === 'votes' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#C7C7C7]/85">
            <p>
              Protected administrator ledger showing OTP-verified mobile numbers
              and email addresses alongside selected UP CM candidates.
            </p>
          </div>

          <div className="overflow-x-auto border border-[#C7C7C7]/30 rounded-lg">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#C7C7C7]/25 text-xs font-mono uppercase text-[#C7C7C7]/80">
                  <th className="py-3 px-4">Channel</th>
                  <th className="py-3 px-4">Verified Contact</th>
                  <th className="py-3 px-4">Selected Candidate</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Submitted At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#C7C7C7]/20">
                {loadingData ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="py-8 px-4 text-center text-sm text-[#C7C7C7]/80"
                    >
                      Loading vote records...
                    </td>
                  </tr>
                ) : votes.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="py-8 px-4 text-center text-sm text-[#C7C7C7]/80"
                    >
                      No votes have been submitted in this poll yet.
                    </td>
                  </tr>
                ) : (
                  votes.map((v) => (
                    <tr
                      key={v.voterKey}
                      className="hover:bg-[#C7C7C7]/[0.05]"
                    >
                      <td className="py-3 px-4 font-mono text-xs uppercase text-[#C7C7C7]/85">
                        {v.contactType}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-[#C7C7C7]">
                        {v.contactType === 'mobile'
                          ? `+91 ${v.contactValue}`
                          : v.contactValue}
                      </td>
                      <td className="py-3 px-4 text-[#C7C7C7]">
                        {v.candidateName}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-[#C7C7C7]/90">
                        {v.otpVerified ? 'OTP Verified' : 'Legacy Record'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs text-[#C7C7C7]/85 tabular-nums">
                        {v.submittedAt
                          ? new Date(v.submittedAt).toLocaleString('en-IN')
                          : 'Pending'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Candidates */}
      {poll && activeTab === 'candidates' && (
        <div className="space-y-6">
          {editorOpen && (
            <form
              onSubmit={handleSaveCandidate}
              className="p-5 sm:p-6 rounded-lg border border-[#C7C7C7]/35 bg-[#C7C7C7]/[0.05] space-y-4"
            >
              <div className="flex items-center justify-between pb-3 border-b border-[#C7C7C7]/25">
                <h2 className="font-display text-xl font-semibold text-[#C7C7C7]">
                  {formState.candidateId
                    ? `Edit ${formState.name}`
                    : 'Add New Candidate'}
                </h2>
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  className="text-xs font-mono text-[#C7C7C7]/85 hover:text-[#C7C7C7] cursor-pointer"
                >
                  Cancel
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label
                    htmlFor="cand-name"
                    className="block text-xs font-mono uppercase text-[#C7C7C7]/85 mb-1"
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
                    className="w-full min-h-[42px] px-3 py-2 rounded-md bg-[#252525] border border-[#C7C7C7]/40 text-sm text-[#C7C7C7]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="cand-party"
                    className="block text-xs font-mono uppercase text-[#C7C7C7]/85 mb-1"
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
                    className="w-full min-h-[42px] px-3 py-2 rounded-md bg-[#252525] border border-[#C7C7C7]/40 text-sm text-[#C7C7C7]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="cand-party-short"
                    className="block text-xs font-mono uppercase text-[#C7C7C7]/85 mb-1"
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
                    className="w-full min-h-[42px] px-3 py-2 rounded-md bg-[#252525] border border-[#C7C7C7]/40 text-sm text-[#C7C7C7]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="cand-constituency"
                    className="block text-xs font-mono uppercase text-[#C7C7C7]/85 mb-1"
                  >
                    Constituency / Base
                  </label>
                  <input
                    id="cand-constituency"
                    type="text"
                    value={formState.constituency}
                    onChange={(e) =>
                      setFormState((p) => ({
                        ...p,
                        constituency: e.target.value,
                      }))
                    }
                    className="w-full min-h-[42px] px-3 py-2 rounded-md bg-[#252525] border border-[#C7C7C7]/40 text-sm text-[#C7C7C7]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="cand-order"
                    className="block text-xs font-mono uppercase text-[#C7C7C7]/85 mb-1"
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
                    className="w-full min-h-[42px] px-3 py-2 rounded-md bg-[#252525] border border-[#C7C7C7]/40 text-sm font-mono text-[#C7C7C7]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="cand-seeded-votes"
                    className="block text-xs font-mono uppercase text-[#C7C7C7]/85 mb-1"
                  >
                    Seeded Sample Baseline Votes
                  </label>
                  <input
                    id="cand-seeded-votes"
                    type="number"
                    min={0}
                    max={10000000}
                    value={formState.seededSampleVotes}
                    onChange={(e) =>
                      setFormState((p) => ({
                        ...p,
                        seededSampleVotes: Math.max(0, Number(e.target.value) || 0),
                      }))
                    }
                    className="w-full min-h-[42px] px-3 py-2 rounded-md bg-[#252525] border border-[#C7C7C7]/40 text-sm font-mono text-[#C7C7C7]"
                  />
                </div>

                <div className="flex items-end pb-2">
                  <label className="inline-flex items-center gap-2 text-sm text-[#C7C7C7] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formState.isActive}
                      onChange={(e) =>
                        setFormState((p) => ({
                          ...p,
                          isActive: e.target.checked,
                        }))
                      }
                      className="w-4 h-4 accent-[#C7C7C7]"
                    />
                    <span>Visible on Public Poll</span>
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="cand-photo-url"
                    className="block text-xs font-mono uppercase text-[#C7C7C7]/85 mb-1"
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
                    className="w-full min-h-[42px] px-3 py-2 rounded-md bg-[#252525] border border-[#C7C7C7]/40 text-sm font-mono text-[#C7C7C7]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="cand-photo-file"
                    className="block text-xs font-mono uppercase text-[#C7C7C7]/85 mb-1"
                  >
                    Or Upload Portrait (PNG / JPEG / WebP, max 2 MB)
                  </label>
                  <label
                    htmlFor="cand-photo-file"
                    className="min-h-[42px] px-3 py-2 rounded-md border border-[#C7C7C7]/45 text-xs sm:text-sm text-[#C7C7C7] hover:border-[#C7C7C7] flex items-center gap-2 cursor-pointer"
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
                  className="block text-xs font-mono uppercase text-[#C7C7C7]/85 mb-1"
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
                  className="w-full px-3 py-2 rounded-md bg-[#252525] border border-[#C7C7C7]/40 text-sm text-[#C7C7C7]"
                />
              </div>

              <div>
                <label
                  htmlFor="cand-background"
                  className="block text-xs font-mono uppercase text-[#C7C7C7]/85 mb-1"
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
                  className="w-full px-3 py-2 rounded-md bg-[#252525] border border-[#C7C7C7]/40 text-sm text-[#C7C7C7]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="cand-positions"
                    className="block text-xs font-mono uppercase text-[#C7C7C7]/85 mb-1"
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
                    className="w-full px-3 py-2 rounded-md bg-[#252525] border border-[#C7C7C7]/40 text-sm text-[#C7C7C7]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="cand-achievements"
                    className="block text-xs font-mono uppercase text-[#C7C7C7]/85 mb-1"
                  >
                    Documented Public Record (one per line)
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
                    className="w-full px-3 py-2 rounded-md bg-[#252525] border border-[#C7C7C7]/40 text-sm text-[#C7C7C7]"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  className="min-h-[42px] px-4 py-2 rounded-md border border-[#C7C7C7]/40 text-sm text-[#C7C7C7] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCandidate}
                  className="min-h-[42px] px-6 py-2 rounded-md bg-[#C7C7C7] text-[#252525] text-sm font-semibold hover:bg-[#C7C7C7]/90 cursor-pointer"
                >
                  {savingCandidate ? 'Saving...' : 'Save Candidate'}
                </button>
              </div>
            </form>
          )}

          <div className="overflow-x-auto border border-[#C7C7C7]/30 rounded-lg">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#C7C7C7]/25 text-xs font-mono uppercase text-[#C7C7C7]/80">
                  <th className="py-3 px-4">Candidate</th>
                  <th className="py-3 px-4">Party</th>
                  <th className="py-3 px-4 text-right">Seeded Sample</th>
                  <th className="py-3 px-4 text-right">Genuine Verified</th>
                  <th className="py-3 px-4 text-right">Total Displayed</th>
                  <th className="py-3 px-4 text-right">Share</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#C7C7C7]/20">
                {poll.candidates.map((c) => (
                  <tr key={c.id} className="hover:bg-[#C7C7C7]/[0.05]">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <CandidateAvatar
                          src={c.photoUrl}
                          name={c.name}
                          sizeClass="w-10 h-10"
                        />
                        <span className="font-medium text-[#C7C7C7]">
                          {c.name}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-[#C7C7C7]/85">{c.party}</td>
                    <td className="py-3 px-4 text-right font-mono text-[#C7C7C7]/85 tabular-nums">
                      {c.seededVotes.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold text-[#C7C7C7] tabular-nums">
                      {c.verifiedVotes.toLocaleString('en-IN')}
                    </td>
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
                          className="p-2 rounded border border-[#C7C7C7]/35 text-[#C7C7C7] hover:border-[#C7C7C7] cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleToggleCandidate(c)}
                          aria-label={
                            c.isActive
                              ? `Deactivate ${c.name}`
                              : `Activate ${c.name}`
                          }
                          className="p-2 rounded border border-[#C7C7C7]/35 text-[#C7C7C7] hover:border-[#C7C7C7] cursor-pointer"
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

      {/* Tab 3: Poll Settings */}
      {activeTab === 'settings' && (
        <form
          onSubmit={handleSaveSettings}
          className="max-w-2xl p-6 rounded-lg border border-[#C7C7C7]/30 bg-[#C7C7C7]/[0.05] space-y-5"
        >
          <div className="pb-3 border-b border-[#C7C7C7]/25">
            <h2 className="font-display text-xl font-semibold text-[#C7C7C7]">
              Poll Configuration &amp; Status
            </h2>
          </div>

          <div>
            <label
              htmlFor="poll-title-input"
              className="block text-xs font-mono uppercase text-[#C7C7C7]/85 mb-1.5"
            >
              Homepage Heading
            </label>
            <input
              id="poll-title-input"
              type="text"
              required
              value={settingsTitle}
              onChange={(e) => setSettingsTitle(e.target.value)}
              className="w-full min-h-[42px] px-3.5 py-2 rounded-md bg-[#252525] border border-[#C7C7C7]/40 text-sm text-[#C7C7C7]"
            />
          </div>

          <div>
            <label
              htmlFor="poll-subtitle-input"
              className="block text-xs font-mono uppercase text-[#C7C7C7]/85 mb-1.5"
            >
              Homepage Subtitle
            </label>
            <input
              id="poll-subtitle-input"
              type="text"
              required
              value={settingsSubtitle}
              onChange={(e) => setSettingsSubtitle(e.target.value)}
              className="w-full min-h-[42px] px-3.5 py-2 rounded-md bg-[#252525] border border-[#C7C7C7]/40 text-sm text-[#C7C7C7]"
            />
          </div>

          <div className="pt-1">
            <label className="inline-flex items-center gap-2.5 text-sm text-[#C7C7C7] cursor-pointer">
              <input
                type="checkbox"
                checked={settingsOpen}
                onChange={(e) => setSettingsOpen(e.target.checked)}
                className="w-4 h-4 accent-[#C7C7C7]"
              />
              <span>Voting Open to Public</span>
            </label>
          </div>

          <button
            type="submit"
            disabled={savingSettings}
            className="min-h-[44px] px-6 py-2.5 rounded-md bg-[#C7C7C7] text-[#252525] text-sm font-semibold hover:bg-[#C7C7C7]/90 cursor-pointer"
          >
            {savingSettings ? 'Saving Settings...' : 'Save Poll Settings'}
          </button>
        </form>
      )}

      {/* Tab 4: Contact Us Inbox */}
      {activeTab === 'inbox' && (
        <div className="border border-[#C7C7C7]/30 rounded-lg p-5 space-y-4">
          <div className="pb-3 border-b border-[#C7C7C7]/25">
            <h2 className="font-display text-lg font-semibold text-[#C7C7C7]">
              Contact Us Inbox
            </h2>
          </div>

          {contactMessages.length === 0 ? (
            <p className="text-sm text-[#C7C7C7]/80">
              No visitor messages received yet.
            </p>
          ) : (
            <ul className="divide-y divide-[#C7C7C7]/20 max-h-96 overflow-y-auto text-xs sm:text-sm">
              {contactMessages.map((msg) => (
                <li key={msg.id} className="py-3 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#C7C7C7]">
                      {msg.subject}
                    </span>
                    <span className="font-mono text-xs text-[#C7C7C7]/75">
                      {msg.createdAt
                        ? new Date(msg.createdAt).toLocaleDateString('en-IN')
                        : ''}
                    </span>
                  </div>
                  <div className="text-xs text-[#C7C7C7]/80">
                    {msg.name} · {msg.email}
                  </div>
                  <p className="text-[#C7C7C7]/90 pt-1">{msg.message}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
