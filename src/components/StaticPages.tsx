import { Check } from 'lucide-react';
import { useState, type FormEvent } from 'react';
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
          observers of Uttar Pradesh politics. Visitors can explore verified
          biographical profiles of prominent political figures, cast one
          verified public-choice vote, and inspect real-time standings.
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
          Poll Transparency & Anti-Duplicate Safeguards
        </h2>
        <ul className="space-y-3 border-t border-[#A6A9AD]/15 pt-4">
          <li className="flex items-start gap-3">
            <span className="font-mono text-xs text-[#A6A9AD]/55 mt-1">01</span>
            <span>
              <strong>Exact Percentage Formula:</strong> Every percentage is
              calculated directly from valid database vote records using{' '}
              <code className="font-mono text-xs">
                (Candidate Valid Votes / Total Valid Votes) × 100
              </code>
              .
            </span>
          </li>
          <li className="flex items-start gap-3">
            <span className="font-mono text-xs text-[#A6A9AD]/55 mt-1">02</span>
            <span>
              <strong>Server-Side One-Vote Enforcement:</strong> Mobile numbers
              are normalized and cryptographically hashed on the server with a
              database uniqueness constraint, blocking repeat submissions from the
              same number across browsers or devices.
            </span>
          </li>
          <li className="flex items-start gap-3">
            <span className="font-mono text-xs text-[#A6A9AD]/55 mt-1">03</span>
            <span>
              <strong>Automated Abuse Controls:</strong> Every vote request
              passes a signed human challenge, hidden honeypot check, per-IP
              sliding rate limits, and 6-digit OTP verification with attempt caps.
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
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, subject, message }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || 'Could not submit your message.');
        return;
      }
      setSubmitted(true);
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch {
      setError('Network error while sending message.');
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
          Data Protection & Hashing
        </div>
        <h1 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-[#A6A9AD]">
          Privacy Policy
        </h1>
      </header>

      <div className="space-y-4 max-w-prose">
        <p>
          We respect participant privacy and collect only the minimum technical
          signals required to run an accurate, duplicate-resistant public-opinion
          poll for Uttar Pradesh.
        </p>
        <h2 className="font-display text-xl font-semibold text-[#A6A9AD] pt-2">
          1. Mobile Verification & Non-Storage of Raw Numbers
        </h2>
        <p>
          When you enter a mobile number to verify your vote, the server
          normalizes the number and immediately converts it into a keyed
          cryptographic digest (HMAC-SHA256). Raw mobile numbers are not
          permanently retained in the public voting ledger and are never sold,
          rented, or shared for political campaigning.
        </p>
        <h2 className="font-display text-xl font-semibold text-[#A6A9AD] pt-2">
          2. Abuse-Prevention Logs
        </h2>
        <p>
          Network IP addresses and browser headers are hashed strictly for
          sliding-window rate limiting and suspicious-activity auditing by poll
          administrators.
        </p>
        <h2 className="font-display text-xl font-semibold text-[#A6A9AD] pt-2">
          3. Contact Form Submissions
        </h2>
        <p>
          Information submitted through the Contact Us form is stored solely to
          review editorial corrections or technical inquiries.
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
          By accessing or participating in <strong>Who Should Lead Uttar Pradesh? – Uttar Pradesh 2027</strong>, you agree to the following platform rules:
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
          2. Fair Participation & Prohibition of Automation
        </h2>
        <p>
          Participants may cast only one verified vote. Using automated bots,
          scripts, virtual numbers, or coordinated manipulation to bypass rate
          limits is strictly prohibited and may result in blocked requests.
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
