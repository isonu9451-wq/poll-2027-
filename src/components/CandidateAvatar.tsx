import { useEffect, useRef, useState } from 'react';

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
  ringClass = 'border border-[#C7C7C7]/35',
}: CandidateAvatarProps) {
  const [failed, setFailed] = useState(false);
  const [isTallPortrait, setIsTallPortrait] = useState(false);
  const imgRef = useRef<HTMLImageElement | null>(null);

  const checkDimensions = (img: HTMLImageElement | null) => {
    if (!img || !img.naturalWidth || !img.naturalHeight) return;
    setIsTallPortrait(img.naturalHeight / img.naturalWidth > 1.22);
  };

  useEffect(() => {
    setFailed(false);
    setIsTallPortrait(false);
    if (imgRef.current?.complete) {
      checkDimensions(imgRef.current);
    }
  }, [src]);

  if (failed || !src) {
    return (
      <div
        className={`${sizeClass} ${ringClass} rounded-full bg-[#C7C7C7]/15 text-[#C7C7C7] flex items-center justify-center font-display font-semibold tracking-wider select-none overflow-hidden shrink-0`}
        aria-label={name}
      >
        <span className="text-xl sm:text-2xl">{getInitials(name)}</span>
      </div>
    );
  }

  return (
    <div
      className={`${sizeClass} ${ringClass} relative rounded-full bg-[#252525] overflow-hidden shrink-0`}
    >
      {isTallPortrait && (
        <img
          src={src}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center scale-110 blur-lg pointer-events-none select-none"
        />
      )}
      <img
        ref={imgRef}
        src={src}
        alt={`Portrait of ${name}`}
        referrerPolicy="no-referrer"
        loading="lazy"
        onLoad={(e) => checkDimensions(e.currentTarget)}
        onError={() => setFailed(true)}
        className={`relative w-full h-full transition-transform duration-300 group-hover:scale-[1.03] ${
          isTallPortrait
            ? 'object-contain object-center [mask-image:linear-gradient(to_right,transparent_0%,black_4%,black_96%,transparent_100%)]'
            : 'object-cover object-top'
        }`}
      />
    </div>
  );
}
