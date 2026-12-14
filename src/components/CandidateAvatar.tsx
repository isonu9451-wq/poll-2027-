import { useState } from 'react';

interface CandidateAvatarProps {
  src: string;
  name: string;
  ringColor?: string;
  sizeClass: string;
  priority?: boolean;
  featured?: boolean;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase();
}

export function CandidateAvatar({
  src,
  name,
  sizeClass,
  priority = false,
  featured = false,
}: CandidateAvatarProps) {
  const [failed, setFailed] = useState(false);

  return (
    <div
      className={`${sizeClass} relative rounded-full shrink-0 overflow-hidden bg-[#E9E4D9] transition-all duration-300 ${
        featured
          ? 'p-[4px] border-[1.5px] border-[#B49A70] ring-1 ring-[#B49A70]/45 ring-offset-4 ring-offset-[#E9E4D9]'
          : 'p-[3px] border border-[#596B50]/55'
      }`}
    >
      {failed ? (
        <div className="w-full h-full rounded-full bg-[#D9D3C7] flex items-center justify-center text-sm font-medium text-[#292B25]">
          {getInitials(name)}
        </div>
      ) : (
        <img
          src={src}
          alt={name}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          onError={() => setFailed(true)}
          className="w-full h-full rounded-full object-cover object-top block bg-[#D9D3C7]"
        />
      )}
    </div>
  );
}
