import { Check } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { submitContactMessage, VoteUserError } from '../lib/pollFirestore';
import type { RankedCandidate } from '../shared/pollLogic';

export function AboutPage({ candidates }: { candidates: RankedCandidate[] }) {
  return (
    <article className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-10">
      <header className="pb-6 border-b border-[#A6A9AD]/15">
        <div className="font-mono text-xs uppercase tracking-widest text-[#A6A9AD]/65">
          Uttar Pradesh 2027 · Independent Civic Platform
        </div>
        <h1 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-[#A6A9AD]">
          About This Public-Opinion Poll
        </h1>
      </header>

      <section className="space-y-4 text-sm sm:text-base text-[#A6A9AD]/85 leading-relaxed max-w-prose">
        <h2 className="font-display text-xl font-semibold text-[#A6A9AD]">
          Purpose & Scope
        </h2>
        <p>
          <strong>Who Should Lead Uttar Pradesh? – Uttar Pradesh 2027</strong> is an
          independent public-opinion platform built exclusively for residents and
          observers of Uttar Pradesh politics. Visitors can explore biographical
          profiles of prominent political figures, submit one vote per 10-digit
          Indian mobile number, and view real-time standings.
        </p>
        <p>
          Inclusion on this platform reflects public-interest discussion ahead of
          the 2027 Uttar Pradesh Legislative Assembly cycle. Listing a leader as
          a poll option does not imply an official Chief Ministerial nomination
          by any party.
        </p>
      </section>

      <section className="space-y-4 text-sm sm:text-base text-[#A6A9AD]/85 leading-relaxed max-w-prose">
        <h2 className="font-display text-xl font-semibold text-[#A6A9AD]">
          Poll Transparency &amp; One-Vote-Per-Number Safeguards
        </h2>
        <ul className="space-y-3 border-t border-[#A6A9AD]/15 pt-4">
          <li className="flex items-start gap-3">
            <span className="font-mono text-xs text-[#A6A9AD]/55 mt-1">01</span>
            <span>
              <strong>Exact Percentage Formula:</strong> Every percentage is
              calculated directly from aggregated candidate tallies using{' '}
              <code className="font-mono text-xs">
                (Candidate Votes / Total Submitted Votes) × 100
              </code>
              .
            </span>
          </li>
          <li className="flex items-start gap-3">
            <span className="font-mono text-xs text-[#A6A9AD]/55 mt-1">02</span>
            <span>
              <strong>Atomic One-Vote-Per-Number Enforcement:</strong> Submitted
              10-digit Indian mobile numbers are normalized and enforced at the
              database level via atomic Firebase Firestore transactions and
              security rules so only one vote is permitted per mobile number per
              poll.
            </span>
          </li>
          <li className="flex items-start gap-3">
            <span className="font-mono text-xs text-[#A6A9AD]/55 mt-1">03</span>
            <span>
              <strong>Unverified Mobile Ownership Notice:</strong> Because this
              poll does not require OTP, login, or registration, recorded
              entries represent submitted mobile numbers and votes rather than
              verified voter identities. Individual phone numbers are protected
              from public view and visible only to authorized administrators.
            </span>
          </li>
        </ul>
      </section>

      <section className="space-y-3 text-xs sm:text-sm text-[#A6A9AD]/75 border-t border-[#A6A9AD]/15 pt-6 max-w-prose">
        <h2 className="font-display text-lg font-semibold text-[#A6A9AD]">
          Official Disclaimer
        </h2>
        <p>
          This website is an independent online public-opinion poll and is not
          affiliated with the Election Commission of India, any government body,
          or any political party. Results represent only the voluntary
          participants of this platform and are not a scientific probability
          survey or official electoral forecast.
        </p>
      </section>

      {candidates.length > 0 && (
        <section className="space-y-2 text-xs text-[#A6A9AD]/60 border-t border-[#A6A9AD]/15 pt-6">
          <h2 className="font-mono uppercase tracking-wider text-[#A6A9AD]/75">
            Portrait Attributions
          </h2>
          <ul className="space-y-1">
            {candidates.map((c) => (
              <li key={c.id}>
                {c.name}: {c.photoAttribution || 'Administrator uploaded media'}
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}

export function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await submitContactMessage({ name, email, subject, message });
      setSubmitted(true);
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch (err) {
      if (err instanceof VoteUserError) {
        setError(err.message);
      } else {
        setError('Could not submit your message. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="max-w-2xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
      <header className="pb-6 border-b border-[#A6A9AD]/15">
        <div className="font-mono text-xs uppercase tracking-widest text-[#A6A9AD]/65">
          Editorial & Corrections Desk
        </div>
        <h1 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-[#A6A9AD]">
          Contact Us
        </h1>
        <p className="mt-2 text-sm text-[#A6A9AD]/75">
          Submit profile corrections, candidate photo licensing notices, or
          platform inquiries for Uttar Pradesh 2027.
        </p>
      </header>

      {submitted ? (
        <div className="mt-8 p-6 rounded-lg border border-[#A6A9AD]/30 bg-[#A6A9AD]/[0.05] space-y-3">
          <div className="flex items-center gap-2 text-[#A6A9AD] font-semibold">
            <Check className="w-5 h-5" aria-hidden="true" />
            <span>Message Received</span>
          </div>
          <p className="text-sm text-[#A6A9AD]/80">
            Thank you for contacting the Uttar Pradesh 2027 Public Poll team. Your
            submission has been recorded for review.
          </p>
          <button
            type="button"
            onClick={() => setSubmitted(false)}
            className="min-h-[40px] px-4 py-2 rounded-md border border-[#A6A9AD]/35 text-xs font-medium text-[#A6A9AD] hover:border-[#A6A9AD] cursor-pointer"
          >
            Send Another Message
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-8 space-y-4">
          {error && (
            <div
              role="alert"
              className="p-3 rounded-md border border-[#A6A9AD]/45 bg-[#A6A9AD]/10 text-sm text-[#A6A9AD]"
            >
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="contact-name"
                className="block text-xs font-mono uppercase tracking-wider text-[#A6A9AD]/75 mb-1.5"
              >
                Full Name
              </label>
              <input
                id="contact-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-md bg-[#0B0B0D] border border-[#A6A9AD]/30 text-[#A6A9AD] text-sm focus:border-[#A6A9AD]"
              />
            </div>

            <div>
              <label
                htmlFor="contact-email"
                className="block text-xs font-mono uppercase tracking-wider text-[#A6A9AD]/75 mb-1.5"
              >
                Email Address
              </label>
              <input
                id="contact-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-md bg-[#0B0B0D] border border-[#A6A9AD]/30 text-[#A6A9AD] text-sm focus:border-[#A6A9AD]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="contact-subject"
              className="block text-xs font-mono uppercase tracking-wider text-[#A6A9AD]/75 mb-1.5"
            >
              Subject
            </label>
            <input
              id="contact-subject"
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-md bg-[#0B0B0D] border border-[#A6A9AD]/30 text-[#A6A9AD] text-sm focus:border-[#A6A9AD]"
            />
          </div>

          <div>
            <label
              htmlFor="contact-message"
              className="block text-xs font-mono uppercase tracking-wider text-[#A6A9AD]/75 mb-1.5"
            >
              Message
            </label>
            <textarea
              id="contact-message"
              rows={5}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-md bg-[#0B0B0D] border border-[#A6A9AD]/30 text-[#A6A9AD] text-sm focus:border-[#A6A9AD]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="min-h-[44px] px-6 py-2.5 rounded-md bg-[#A6A9AD] text-[#0B0B0D] text-sm font-semibold hover:bg-[#A6A9AD]/90 disabled:opacity-50 transition-colors cursor-pointer"
          >
            {loading ? 'Sending...' : 'Send Message'}
          </button>
        </form>
      )}
    </section>
  );
}

export function PrivacyPolicyPage() {
  return (
    <article className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-6 text-sm sm:text-base text-[#A6A9AD]/85 leading-relaxed">
      <header className="pb-6 border-b border-[#A6A9AD]/15">
        <div className="font-mono text-xs uppercase tracking-widest text-[#A6A9AD]/65">
          Phone Number Collection &amp; Data Protection
        </div>
        <h1 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-[#A6A9AD]">
          Privacy Policy
        </h1>
      </header>

      <div className="space-y-4 max-w-prose">
        <p>
          We respect participant privacy and disclose clearly how submitted
          10-digit Indian mobile numbers and vote selections are collected,
          stored, and restricted on this Uttar Pradesh 2027 public-opinion poll.
        </p>

        <h2 className="font-display text-xl font-semibold text-[#A6A9AD] pt-2">
          1. Collection &amp; Storage of Submitted Mobile Numbers
        </h2>
        <p>
          When you submit a vote, the platform asks only for your 10-digit
          Indian mobile number. After normalizing the number, we store the
          submitted mobile number together with your selected candidate ID,
          selected candidate name, poll ID, and vote submission timestamp inside
          a protected Firebase Firestore record.
        </p>

        <h2 className="font-display text-xl font-semibold text-[#A6A9AD] pt-2">
          2. How Phone Numbers Are Used
        </h2>
        <p>
          Submitted mobile numbers are used strictly to enforce a limit of one
          vote per normalized mobile number per poll and to allow authorized
          poll administrators to audit submitted mobile numbers alongside their
          selected candidates. Because OTP, SMS, and account registration are not
          used, stored entries represent submitted mobile numbers and votes
          rather than verified voter identities. Submitted numbers are never
          sold, rented, or used for political campaigning or commercial
          messaging.
        </p>

        <h2 className="font-display text-xl font-semibold text-[#A6A9AD] pt-2">
          3. Public Privacy &amp; Administrator-Only Access
        </h2>
        <p>
          Firebase Firestore security rules prevent public website visitors and
          other participants from reading individual phone numbers or individual
          voting records. Public visitors see only aggregated candidate vote
          counts and percentages. Access to individual submitted mobile numbers
          and voting records is restricted solely to authenticated, authorized
          poll administrators.
        </p>

        <h2 className="font-display text-xl font-semibold text-[#A6A9AD] pt-2">
          4. Contact Form Submissions
        </h2>
        <p>
          Information submitted through the Contact Us form is stored in
          administrator-protected Firestore records solely to review editorial
          corrections or technical inquiries.
        </p>
      </div>
    </article>
  );
}

export function TermsPage() {
  return (
    <article className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-6 text-sm sm:text-base text-[#A6A9AD]/85 leading-relaxed">
      <header className="pb-6 border-b border-[#A6A9AD]/15">
        <div className="font-mono text-xs uppercase tracking-widest text-[#A6A9AD]/65">
          Platform Usage Rules
        </div>
        <h1 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-[#A6A9AD]">
          Terms &amp; Conditions
        </h1>
      </header>

      <div className="space-y-4 max-w-prose">
        <p>
          By accessing or participating in{' '}
          <strong>Who Should Lead Uttar Pradesh? – Uttar Pradesh 2027</strong>,
          you agree to the following platform rules:
        </p>
        <h2 className="font-display text-xl font-semibold text-[#A6A9AD] pt-2">
          1. Independent Public-Opinion Poll Only
        </h2>
        <p>
          This platform conducts an informal online public-opinion poll solely
          for Uttar Pradesh. Results do not represent official election counts,
          statutory voter rolls, or certified party nominations.
        </p>
        <h2 className="font-display text-xl font-semibold text-[#A6A9AD] pt-2">
          2. Fair Participation &amp; One Vote Per Mobile Number
        </h2>
        <p>
          Participants may submit only one vote per 10-digit Indian mobile
          number per poll. Using automated bots, scripts, or fabricated batches
          of numbers to manipulate standings is strictly prohibited.
        </p>
        <h2 className="font-display text-xl font-semibold text-[#A6A9AD] pt-2">
          3. Editorial Accuracy
        </h2>
        <p>
          Candidate biographies summarize publicly documented legislative and
          executive positions. Corrections may be submitted through the Contact
          Us page.
        </p>
      </div>
    </article>
  );
}
