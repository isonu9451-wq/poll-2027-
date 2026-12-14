import { useState, type FormEvent } from 'react';
import { ArrowLeft, CheckCircle2, Share2, X } from 'lucide-react';
import { CANDIDATES, type Language } from '../config/candidates';
import type { Translations } from '../config/i18n';
import { submitContactMessage } from '../lib/janmatFirestore';

interface InfoShellProps {
  title: string;
  onBack: () => void;
  t: Translations;
  children: React.ReactNode;
}

function InfoShell({ title, onBack, t, children }: InfoShellProps) {
  return (
    <section className="max-w-[920px] mx-auto px-4 sm:px-8 py-8 sm:py-10 space-y-6">
      <div className="flex items-center gap-3.5">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] px-3.5 rounded-sm bg-[#EFEBE2] hover:bg-[#D9D3C7] border border-[#C6BFAE] text-xs font-medium uppercase tracking-[0.12em] text-[#292B25] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t.backBtn}</span>
        </button>
        <h1 className="font-editorial text-2xl sm:text-3xl font-medium text-[#292B25]">
          {title}
        </h1>
      </div>

      <div className="bg-[#EFEBE2]/90 border border-[#CFC8BA] rounded-sm p-5 sm:p-7 space-y-4 text-sm text-[#292B25] leading-relaxed">
        {children}
      </div>
    </section>
  );
}

export function HowItWorksView({
  lang,
  t,
  onBack,
}: {
  lang: Language;
  t: Translations;
  onBack: () => void;
}) {
  const steps = [
    {
      num: '01',
      title: t.howItWorksStep1Title,
      body: t.howItWorksStep1Body,
    },
    {
      num: '02',
      title: t.howItWorksStep2Title,
      body: t.howItWorksStep2Body,
    },
    {
      num: '03',
      title: t.howItWorksStep3Title,
      body: t.howItWorksStep3Body,
    },
  ];

  return (
    <InfoShell title={t.howItWorksTitle} onBack={onBack} t={t}>
      <div className="divide-y divide-[#D9D3C7]">
        {steps.map((step) => (
          <div key={step.num} className="py-4 first:pt-0 last:pb-0 flex items-start gap-4">
            <span className="font-editorial italic text-base text-[#7F663C] shrink-0 pt-0.5 tabular-nums">
              {step.num}
            </span>
            <div className="space-y-1">
              <h2 className="text-xs font-medium uppercase tracking-[0.14em] text-[#292B25]">
                {step.title}
              </h2>
              <p className="text-sm text-[#54564D] leading-relaxed">
                {step.body}
              </p>
            </div>
          </div>
        ))}
      </div>

      <div className="pt-4 border-t border-[#D9D3C7] space-y-2 text-xs sm:text-sm text-[#54564D]">
        <p>
          {lang === 'hi'
            ? 'मतदान में भाग लेने के लिए न्यूनतम आयु 18 वर्ष आवश्यक है। कोई OTP, फ़ोन नंबर या IP-आधारित अवरोध उपयोग नहीं किया जाता।'
            : 'Participants must be at least 18 years old. No SMS/email OTP, phone number collection, or IP-based lockouts are used.'}
        </p>
        <p>
          {lang === 'hi'
            ? 'प्रारंभिक तुलना के लिए कुल आँकड़ों में 1,00,000 आधारभूत नमूना मत शामिल हैं, और ज़िलावार पार्टी बढ़त कम से कम 50 सत्यापित मतों के बाद दिखाई जाती है।'
            : 'Standings include 100,000 baseline sample votes alongside verified public submissions, and district party leads appear once a district reaches at least 50 votes.'}
        </p>
      </div>

      <div className="pt-2">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] px-6 rounded-sm bg-[#292B25] hover:bg-[#1B1D19] text-[#E9E4D9] border border-[#292B25] hover:border-[#B49A70] text-xs font-medium uppercase tracking-[0.14em] cursor-pointer transition-colors"
        >
          {t.closeBtn}
        </button>
      </div>
    </InfoShell>
  );
}

export function AboutView({
  lang,
  t,
  onBack,
}: {
  lang: Language;
  t: Translations;
  onBack: () => void;
}) {
  return (
    <InfoShell title={t.menuAbout} onBack={onBack} t={t}>
      <p>
        {lang === 'hi'
          ? 'जनमत (यूपी 2027 · जनता की पसंद) एक स्वतंत्र, अनौपचारिक जनमत सर्वेक्षण मंच है। यह किसी राजनीतिक दल, उम्मीदवार या सरकारी निर्वाचन संस्था से संबद्ध नहीं है और न ही यह कोई आधिकारिक चुनाव परिणाम या भविष्यवाणी है।'
          : 'Janmat (UP 2027 · Public Choice) is an independent, unofficial public opinion poll platform. It is not affiliated with any political party, candidate, or official election authority, and it is not an official election result or prediction.'}
      </p>
      <div className="pt-3 border-t border-[#D9D3C7] space-y-2">
        <h2 className="font-editorial text-xl font-medium text-[#292B25]">
          {t.howItWorksTitle}
        </h2>
        <p className="text-[#54564D]">
          {lang === 'hi'
            ? 'प्रारंभिक सार्वजनिक तुलना के लिए कुल आँकड़ों में 1,00,000 आधारभूत नमूना मत शामिल हैं। सभी नए सार्वजनिक मत Google साइन-इन सत्यापन के बाद सभी 75 ज़िलों में प्रति खाते केवल एक बार दर्ज किए जाते हैं, और ज़िलावार बढ़त केवल तभी दिखती है जब उस ज़िले में कम से कम 50 सत्यापित मत हों।'
            : 'Standings include 100,000 baseline sample votes alongside live Google-verified votes. Each Google account may submit exactly one verified vote across all 75 districts, and district party leads display only once a district reaches at least 50 verified votes.'}
        </p>
      </div>

      <div className="pt-4 border-t border-[#D9D3C7] space-y-2.5">
        <h2 className="font-editorial text-xl font-medium text-[#292B25]">
          {lang === 'hi'
            ? 'फ़ोटो श्रेय (Wikimedia Commons)'
            : 'Portrait Credits (Wikimedia Commons)'}
        </h2>
        <ul className="space-y-1.5 text-xs text-[#54564D]">
          {CANDIDATES.map((c) => (
            <li key={c.id}>
              <span className="font-medium text-[#292B25]">{c.name[lang]}:</span>{' '}
              {c.photoCredit}
            </li>
          ))}
        </ul>
      </div>
    </InfoShell>
  );
}

export function ContactView({
  lang,
  t,
  onBack,
}: {
  lang: Language;
  t: Translations;
  onBack: () => void;
}) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (name.trim().length < 2) {
      setError(
        lang === 'hi' ? 'कृपया अपना नाम लिखें।' : 'Please enter your full name.',
      );
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError(
        lang === 'hi'
          ? 'कृपया एक मान्य ईमेल पता दर्ज करें।'
          : 'Please enter a valid email address.',
      );
      return;
    }
    if (subject.trim().length < 3 || message.trim().length < 10) {
      setError(
        lang === 'hi'
          ? 'कृपया विषय और कम से कम 10 अक्षरों का संदेश लिखें।'
          : 'Please include a subject and at least 10 characters in your message.',
      );
      return;
    }

    setSubmitting(true);
    try {
      await submitContactMessage({ name, email, subject, message });
      setSent(true);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to send your message.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <InfoShell title={t.menuContact} onBack={onBack} t={t}>
      {sent ? (
        <div className="py-4 text-center space-y-3">
          <div className="w-12 h-12 mx-auto rounded-full bg-[#E9E4D9] border border-[#596B50] text-[#596B50] flex items-center justify-center">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <p className="font-editorial text-xl font-medium text-[#292B25]">
            {lang === 'hi' ? 'संदेश प्राप्त हुआ' : 'Message received'}
          </p>
          <p className="text-xs text-[#54564D]">
            {lang === 'hi'
              ? 'जनमत टीम से संपर्क करने के लिए धन्यवाद।'
              : 'Thank you for contacting Janmat UP 2027.'}
          </p>
        </div>
      ) : (
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div>
            <label htmlFor="contact-name" className="block text-[11px] font-medium uppercase tracking-[0.14em] text-[#54564D] mb-1.5">
              {lang === 'hi' ? 'नाम' : 'Name'}
            </label>
            <input
              id="contact-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              minLength={2}
              maxLength={120}
              className="w-full min-h-[44px] px-3.5 rounded-sm bg-[#E9E4D9] border border-[#C6BFAE] text-sm text-[#292B25]"
            />
          </div>

          <div>
            <label htmlFor="contact-email" className="block text-[11px] font-medium uppercase tracking-[0.14em] text-[#54564D] mb-1.5">
              {lang === 'hi' ? 'ईमेल' : 'Email'}
            </label>
            <input
              id="contact-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              maxLength={160}
              className="w-full min-h-[44px] px-3.5 rounded-sm bg-[#E9E4D9] border border-[#C6BFAE] text-sm text-[#292B25]"
            />
          </div>

          <div>
            <label htmlFor="contact-subject" className="block text-[11px] font-medium uppercase tracking-[0.14em] text-[#54564D] mb-1.5">
              {lang === 'hi' ? 'विषय' : 'Subject'}
            </label>
            <input
              id="contact-subject"
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              required
              minLength={3}
              maxLength={180}
              className="w-full min-h-[44px] px-3.5 rounded-sm bg-[#E9E4D9] border border-[#C6BFAE] text-sm text-[#292B25]"
            />
          </div>

          <div>
            <label htmlFor="contact-message" className="block text-[11px] font-medium uppercase tracking-[0.14em] text-[#54564D] mb-1.5">
              {lang === 'hi' ? 'संदेश' : 'Message'}
            </label>
            <textarea
              id="contact-message"
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              required
              minLength={10}
              maxLength={3000}
              className="w-full p-3.5 rounded-sm bg-[#E9E4D9] border border-[#C6BFAE] text-sm text-[#292B25]"
            />
          </div>

          {error && (
            <p role="alert" className="text-xs text-[#9A3412]">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="min-h-[48px] w-full px-5 rounded-sm bg-[#292B25] hover:bg-[#1B1D19] disabled:opacity-60 text-[#E9E4D9] border border-[#292B25] hover:border-[#B49A70] text-xs font-medium uppercase tracking-[0.16em] cursor-pointer transition-all"
          >
            {submitting
              ? lang === 'hi'
                ? 'भेजा जा रहा है…'
                : 'Sending…'
              : lang === 'hi'
                ? 'संदेश भेजें'
                : 'Send message'}
          </button>
        </form>
      )}
    </InfoShell>
  );
}

export function PrivacyView({
  lang,
  t,
  onBack,
}: {
  lang: Language;
  t: Translations;
  onBack: () => void;
}) {
  return (
    <InfoShell title={t.menuPrivacy} onBack={onBack} t={t}>
      <p>
        {lang === 'hi'
          ? 'जनमत भारतीय डिजिटल व्यक्तिगत डेटा संरक्षण (DPDP) अधिनियम के सिद्धांतों का पालन करता है।'
          : 'Janmat follows data-minimization principles aligned with India’s Digital Personal Data Protection (DPDP) Act.'}
      </p>
      <ul className="space-y-2 text-[#54564D] list-disc pl-5">
        <li>
          {lang === 'hi'
            ? 'वोट देने से पहले आपकी स्पष्ट सहमति के बिना कोई डेटा सहेजा नहीं जाता।'
            : 'No vote data is stored without your explicit consent prior to Google Sign-In.'}
        </li>
        <li>
          {lang === 'hi'
            ? 'प्रति Google खाते केवल एक मत की सीमा लागू करने हेतु Google खाता पहचान (sub), चयनित उम्मीदवार, आयु (18–99) और ज़िला सहेजा जाता है।'
            : 'Only your Google subject identifier, candidate choice, age (18–99), district, and timestamp are recorded to enforce one vote per Google account.'}
        </li>
        <li>
          {lang === 'hi'
            ? 'कोई IP-आधारित अवरोध, तृतीय-पक्ष विज्ञापन ट्रैकर या OTP/मोबाइल नंबर संग्रह नहीं किया जाता।'
            : 'Janmat does not track IP addresses, store phone numbers, or embed third-party ad trackers.'}
        </li>
      </ul>
    </InfoShell>
  );
}

export function TermsView({
  lang,
  t,
  onBack,
}: {
  lang: Language;
  t: Translations;
  onBack: () => void;
}) {
  return (
    <InfoShell title={t.menuTerms} onBack={onBack} t={t}>
      <p>
        {lang === 'hi'
          ? 'जनमत केवल सूचनात्मक एवं जनमत सहभागिता के लिए एक अनौपचारिक सर्वेक्षण है। प्रतिभागियों की आयु कम से कम 18 वर्ष होनी चाहिए और प्रत्येक Google खाते से केवल एक ही मत स्वीकार किया जाता है।'
          : 'Janmat is an unofficial public opinion poll provided solely for civic engagement. Participants must be at least 18 years old and may submit only one verified vote per Google account.'}
      </p>
      <p className="text-[#54564D]">
        {lang === 'hi'
          ? 'परिणाम केवल प्रतिभागियों की राय को दर्शाते हैं और किसी भी आधिकारिक निर्वाचन परिणाम का प्रतिनिधित्व नहीं करते।'
          : 'Displayed figures reflect participant submissions plus disclosed baseline sample votes and do not represent official election outcomes.'}
      </p>
    </InfoShell>
  );
}

export function IosInstallDialog({
  open,
  t,
  onClose,
}: {
  open: boolean;
  t: Translations;
  onClose: () => void;
}) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#292B25]/55 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="ios-install-title"
        className="w-full max-w-[440px] bg-[#EFEBE2] border border-[#B49A70]/60 rounded-sm p-5 space-y-4 shadow-xl"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 id="ios-install-title" className="font-editorial text-xl font-medium text-[#292B25]">
            {t.iosInstallTitle}
          </h2>
          <button
            type="button"
            aria-label={t.closeBtn}
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] rounded-sm bg-[#E9E4D9] border border-[#C6BFAE] flex items-center justify-center text-[#292B25] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2.5 text-sm text-[#54564D]">
          <p className="flex items-center gap-2">
            <Share2 className="w-4 h-4 text-[#596B50] shrink-0" />
            <span>{t.iosInstallStep1}</span>
          </p>
          <p>{t.iosInstallStep2}</p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="min-h-[44px] w-full px-4 rounded-sm bg-[#292B25] hover:bg-[#1B1D19] text-[#E9E4D9] text-xs font-medium uppercase tracking-[0.14em] cursor-pointer transition-colors"
        >
          {t.iosInstallClose}
        </button>
      </div>
    </div>
  );
}
