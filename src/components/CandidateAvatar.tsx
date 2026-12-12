import { useState } from 'react';

interface CandidateAvatarProps {
  src: string;
  name: string;
  ringColor: string;
  sizeClass: string;
  priority?: boolean;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase();
}

export function CandidateAvatar({
  src,
  name,
  ringColor,
  sizeClass,
  priority = false,
}: CandidateAvatarProps) {
  const [failed, setFailed] = useState(false);

  return (
    <div
      className={`${sizeClass} relative rounded-full p-[3px] shrink-0 bg-white overflow-hidden`}
      style={{ border: `2.5px solid ${ringColor}` }}
    >
      {failed ? (
        <div className="w-full h-full rounded-full bg-[#F7F7F7] flex items-center justify-center text-sm font-semibold text-[#0D0D0D]">
          {getInitials(name)}
        </div>
      ) : (
        <img
          src={src}
          alt={name}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          onError={() => setFailed(true)}
          className="w-full h-full rounded-full object-cover object-top block bg-[#F7F7F7]"
        />
      )}
    </div>
  );
}
