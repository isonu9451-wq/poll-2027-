import { Check } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { submitContactMessage, VoteUserError } from '../lib/pollFirestore';
import type { RankedCandidate } from '../shared/pollLogic';

export function AboutPage({ candidates }: { candidates: RankedCandidate[] }) {
  return (
    <article className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-10">
      <header className="pb-6 border-b border-[#C7C7C7]/25">
        <div className="font-mono text-xs uppercase tracking-widest text-[#C7C7C7]/80">
          Uttar Pradesh 2027 · Unofficial Public Opinion Poll
        </div>
        <h1 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-[#C7C7C7]">
          About This Public-Opinion Poll
        </h1>
      </header>

      <section className="space-y-4 text-sm sm:text-base text-[#C7C7C7]/90 leading-relaxed max-w-prose">
        <h2 className="font-display text-xl font-semibold text-[#C7C7C7]">
          Purpose &amp; Scope
        </h2>
        <p>
          <strong>Who Should Lead Uttar Pradesh? – Uttar Pradesh 2027</strong> is an
          independent public-opinion platform built exclusively for Uttar Pradesh.
          Visitors can review the four featured Chief Minister contenders, verify
          participation once via mobile or email OTP, and inspect live
          aggregated standings.
        </p>
        <p>
          Inclusion on this platform reflects public-interest discussion ahead of
          the 2027 Uttar Pradesh Legislative Assembly cycle. It is not an official
          election survey, prediction, or party nomination list.
        </p>
      </section>

      <section className="space-y-4 text-sm sm:text-base text-[#C7C7C7]/90 leading-relaxed max-w-prose">
        <h2 className="font-display text-xl font-semibold text-[#C7C7C7]">
          Poll Transparency &amp; OTP Verification Safeguards
        </h2>
        <ul className="space-y-3 border-t border-[#C7C7C7]/25 pt-4">
          <li className="flex items-start gap-3">
            <span className="font-mono text-xs text-[#C7C7C7]/80 mt-1">01</span>
            <span>
              <strong>Exact Percentage Formula &amp; Seeded Disclosure:</strong>{' '}
              Every percentage is calculated dynamically from database totals
              using{' '}
              <code className="font-mono text-xs">
                (Candidate Votes / Total Valid Votes) × 100
              </code>
              . Any initial sample/seeded counts displayed during testing are
              openly disclosed as non-verified baseline counts and tracked
              separately from genuine OTP-verified public votes in the
              administrator dashboard.
            </span>
          </li>
          <li className="flex items-start gap-3">
            <span className="font-mono text-xs text-[#C7C7C7]/80 mt-1">02</span>
            <span>
              <strong>Server-Side OTP &amp; One-Vote-Per-Contact Limit:</strong>{' '}
              Votes require a single-use 6-digit OTP sent to a 10-digit Indian
              mobile number or email address via a configured OTP provider,
              combined with atomic database uniqueness checks so each verified
              contact can vote only once per poll.
            </span>
          </li>
          <li className="flex items-start gap-3">
            <span className="font-mono text-xs text-[#C7C7C7]/80 mt-1">03</span>
            <span>
              <strong>Strict Privacy Protection:</strong> Mobile numbers, email
              addresses, and individual voting records are never exposed to the
              public or passed to advertising providers.
            </span>
          </li>
        </ul>
      </section>

      <section className="space-y-3 text-xs sm:text-sm text-[#C7C7C7]/85 border-t border-[#C7C7C7]/25 pt-6 max-w-prose">
        <h2 className="font-display text-lg font-semibold text-[#C7C7C7]">
          Official Disclaimer
        </h2>
        <p>
          This website is an unofficial online public opinion poll and is not
          affiliated with the Election Commission of India, any government body,
          or any political party. Results represent voluntary online participants
          and are not an election prediction or official electoral result.
        </p>
      </section>

      {candidates.length > 0 && (
        <section className="space-y-2 text-xs text-[#C7C7C7]/80 border-t border-[#C7C7C7]/25 pt-6">
          <h2 className="font-mono uppercase tracking-wider text-[#C7C7C7]/90">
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
      <header className="pb-6 border-b border-[#C7C7C7]/25">
        <div className="font-mono text-xs uppercase tracking-widest text-[#C7C7C7]/80">
          Editorial &amp; Corrections Desk
        </div>
        <h1 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-[#C7C7C7]">
          Contact Us
        </h1>
        <p className="mt-2 text-sm text-[#C7C7C7]/85">
          Submit profile corrections, candidate photo licensing notices, or
          platform inquiries for Uttar Pradesh 2027.
        </p>
      </header>

      {submitted ? (
        <div className="mt-8 p-6 rounded-lg border border-[#C7C7C7]/40 bg-[#C7C7C7]/[0.06] space-y-3">
          <div className="flex items-center gap-2 text-[#C7C7C7] font-semibold">
            <Check className="w-5 h-5" aria-hidden="true" />
            <span>Message Received</span>
          </div>
          <p className="text-sm text-[#C7C7C7]/90">
            Thank you for contacting the Uttar Pradesh 2027 Public Poll team. Your
            submission has been recorded for review.
          </p>
          <button
            type="button"
            onClick={() => setSubmitted(false)}
            className="min-h-[40px] px-4 py-2 rounded-md border border-[#C7C7C7]/45 text-xs font-medium text-[#C7C7C7] hover:border-[#C7C7C7] cursor-pointer"
          >
            Send Another Message
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-8 space-y-4">
          {error && (
            <div
              role="alert"
              className="p-3 rounded-md border border-[#C7C7C7]/55 bg-[#C7C7C7]/12 text-sm text-[#C7C7C7]"
            >
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="contact-name"
                className="block text-xs font-mono uppercase tracking-wider text-[#C7C7C7]/85 mb-1.5"
              >
                Full Name
              </label>
              <input
                id="contact-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-md bg-[#252525] border border-[#C7C7C7]/40 text-[#C7C7C7] text-sm focus:border-[#C7C7C7]"
              />
            </div>

            <div>
              <label
                htmlFor="contact-email"
                className="block text-xs font-mono uppercase tracking-wider text-[#C7C7C7]/85 mb-1.5"
              >
                Email Address
              </label>
              <input
                id="contact-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-md bg-[#252525] border border-[#C7C7C7]/40 text-[#C7C7C7] text-sm focus:border-[#C7C7C7]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="contact-subject"
              className="block text-xs font-mono uppercase tracking-wider text-[#C7C7C7]/85 mb-1.5"
            >
              Subject
            </label>
            <input
              id="contact-subject"
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-md bg-[#252525] border border-[#C7C7C7]/40 text-[#C7C7C7] text-sm focus:border-[#C7C7C7]"
            />
          </div>

          <div>
            <label
              htmlFor="contact-message"
              className="block text-xs font-mono uppercase tracking-wider text-[#C7C7C7]/85 mb-1.5"
            >
              Message
            </label>
            <textarea
              id="contact-message"
              rows={5}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-md bg-[#252525] border border-[#C7C7C7]/40 text-[#C7C7C7] text-sm focus:border-[#C7C7C7]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="min-h-[44px] px-6 py-2.5 rounded-md bg-[#C7C7C7] text-[#252525] text-sm font-semibold hover:bg-[#C7C7C7]/90 disabled:opacity-50 transition-colors cursor-pointer"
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
    <article className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-6 text-sm sm:text-base text-[#C7C7C7]/90 leading-relaxed">
      <header className="pb-6 border-b border-[#C7C7C7]/25">
        <div className="font-mono text-xs uppercase tracking-widest text-[#C7C7C7]/80">
          Contact Protection &amp; Poll Privacy
        </div>
        <h1 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-[#C7C7C7]">
          Privacy Policy
        </h1>
      </header>

      <div className="space-y-4 max-w-prose">
        <p>
          We respect participant privacy and clearly disclose how 10-digit
          Indian mobile numbers, email addresses, and vote selections are
          collected, verified, stored, and protected on this Uttar Pradesh 2027
          public opinion poll.
        </p>

        <h2 className="font-display text-xl font-semibold text-[#C7C7C7] pt-2">
          1. Contact Collection &amp; OTP Verification
        </h2>
        <p>
          When casting a vote, you choose either a 10-digit Indian mobile number
          or an email address to receive a one-time verification code (OTP). Once
          verified, your normalized contact detail is stored alongside your
          selected candidate ID, selected candidate name, poll ID, OTP
          verification proof ID, and submission timestamp inside a protected
          Firebase Firestore record.
        </p>

        <h2 className="font-display text-xl font-semibold text-[#C7C7C7] pt-2">
          2. How Contact Details Are Used
        </h2>
        <p>
          Mobile numbers and email addresses are used strictly for one-time OTP
          delivery, preventing duplicate votes (one vote per verified contact per
          poll), and authorized poll administration audits. Submitted contact
          details are never sold, rented, published, or used for political
          campaigning or commercial messaging.
        </p>

        <h2 className="font-display text-xl font-semibold text-[#C7C7C7] pt-2">
          3. Public Privacy &amp; Advertising Separation
        </h2>
        <p>
          Firestore security rules block public website visitors and other
          participants from reading any mobile numbers, email addresses, or
          individual voting records. Public visitors view only aggregated vote
          counts and percentages. Banner advertisement spaces never receive
          individual political choices, mobile numbers, or email addresses.
        </p>

        <h2 className="font-display text-xl font-semibold text-[#C7C7C7] pt-2">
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
    <article className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-6 text-sm sm:text-base text-[#C7C7C7]/90 leading-relaxed">
      <header className="pb-6 border-b border-[#C7C7C7]/25">
        <div className="font-mono text-xs uppercase tracking-widest text-[#C7C7C7]/80">
          Platform Usage Rules
        </div>
        <h1 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-[#C7C7C7]">
          Terms &amp; Conditions
        </h1>
      </header>

      <div className="space-y-4 max-w-prose">
        <p>
          By accessing or participating in{' '}
          <strong>Who Should Lead Uttar Pradesh? – Uttar Pradesh 2027</strong>,
          you agree to the following platform rules:
        </p>
        <h2 className="font-display text-xl font-semibold text-[#C7C7C7] pt-2">
          1. Unofficial Public-Opinion Poll Only
        </h2>
        <p>
          This platform conducts an unofficial online public-opinion poll solely
          for Uttar Pradesh. Results are not an election prediction, official
          election count, statutory voter roll, or party nomination list.
        </p>
        <h2 className="font-display text-xl font-semibold text-[#C7C7C7] pt-2">
          2. Fair Participation &amp; One Vote Per Verified Contact
        </h2>
        <p>
          Participants may submit only one OTP-verified vote per mobile number or
          email address per poll. Automated bots, scripts, or bulk fabricated
          submissions are strictly prohibited.
        </p>
        <h2 className="font-display text-xl font-semibold text-[#C7C7C7] pt-2">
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
