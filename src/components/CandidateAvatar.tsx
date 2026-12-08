import { useState } from 'react';

interface CandidateAvatarProps {
  src: string;
  name: string;
  sizeClass: string;
  ringClass?: string;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase();
}

export function CandidateAvatar({
  src,
  name,
  sizeClass,
  ringClass = 'border border-[#D5A66D]/35',
}: CandidateAvatarProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`${sizeClass} ${ringClass} rounded-full bg-[#D5A66D]/15 text-[#D5A66D] flex items-center justify-center font-display font-semibold tracking-wider select-none overflow-hidden shrink-0`}
        aria-label={name}
      >
        <span className="text-xl sm:text-2xl">{getInitials(name)}</span>
      </div>
    );
  }

  return (
    <div
      className={`${sizeClass} ${ringClass} rounded-full bg-[#25445A] overflow-hidden shrink-0`}
    >
      <img
        src={src}
        alt={`Portrait of ${name}`}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.03]"
      />
    </div>
  );
}
