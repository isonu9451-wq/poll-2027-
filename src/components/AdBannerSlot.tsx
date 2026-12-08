import { useEffect, useRef, useState } from 'react';

export type AdPlacement = 'top' | 'bottom';

interface AdBannerSlotProps {
  placement: AdPlacement;
}

declare global {
  interface Window {
    adsbygoogle?: Array<Record<string, unknown>>;
  }
}

function resolveSlotIds(placement: AdPlacement): {
  desktopSlot: string;
  mobileSlot: string;
} {
  if (placement === 'top') {
    return {
      desktopSlot: (
        import.meta.env.VITE_ADSENSE_SLOT_TOP_DESKTOP ||
        import.meta.env.VITE_ADSENSE_SLOT_DESKTOP ||
        ''
      ).trim(),
      mobileSlot: (
        import.meta.env.VITE_ADSENSE_SLOT_TOP_MOBILE ||
        import.meta.env.VITE_ADSENSE_SLOT_MOBILE ||
        ''
      ).trim(),
    };
  }
  return {
    desktopSlot: (
      import.meta.env.VITE_ADSENSE_SLOT_BOTTOM_DESKTOP ||
      import.meta.env.VITE_ADSENSE_SLOT_LOWER_DESKTOP ||
      ''
    ).trim(),
    mobileSlot: (
      import.meta.env.VITE_ADSENSE_SLOT_BOTTOM_MOBILE ||
      import.meta.env.VITE_ADSENSE_SLOT_LOWER_MOBILE ||
      ''
    ).trim(),
  };
}

export function AdBannerSlot({ placement }: AdBannerSlotProps) {
  const pushedRef = useRef(false);
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true,
  );

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)');
    const sync = () => setIsDesktop(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const clientId = (import.meta.env.VITE_ADSENSE_CLIENT_ID || '').trim();
  const { desktopSlot, mobileSlot } = resolveSlotIds(placement);
  const activeSlot = isDesktop ? desktopSlot : mobileSlot || desktopSlot;
  const isConfigured = Boolean(clientId && activeSlot);

  useEffect(() => {
    if (!isConfigured || pushedRef.current) return;

    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[data-adsense-loader="true"]',
    );
    if (!existingScript) {
      const script = document.createElement('script');
      script.async = true;
      script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(clientId)}`;
      script.crossOrigin = 'anonymous';
      script.dataset.adsenseLoader = 'true';
      document.head.appendChild(script);
    }

    try {
      window.adsbygoogle = window.adsbygoogle || [];
      window.adsbygoogle.push({});
      pushedRef.current = true;
    } catch {
      // AdSense script blocked or still loading; container remains clean.
    }
  }, [isConfigured, clientId]);

  const spacingClass = placement === 'top' ? 'mt-4 mb-2' : 'mt-8';

  const ariaLabel =
    placement === 'top'
      ? 'Top horizontal advertisement space'
      : 'Bottom horizontal advertisement space';

  return (
    <aside
      aria-label={ariaLabel}
      data-testid={`ad-slot-${placement}`}
      className={`w-full ${spacingClass}`}
    >
      <div className="flex items-center justify-between mb-1 px-0.5">
        <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#D5A66D]/80">
          Advertisement
        </span>
      </div>

      {isConfigured ? (
        <div className="w-full min-h-[64px] sm:min-h-[90px] rounded-md border border-[#D5A66D]/25 bg-[#25445A] overflow-hidden flex items-center justify-center">
          <ins
            className="adsbygoogle block w-full"
            data-ad-client={clientId}
            data-ad-slot={activeSlot}
            data-ad-format="auto"
            data-full-width-responsive="true"
          />
        </div>
      ) : (
        <div
          aria-label="Empty advertisement placeholder"
          className="w-full h-[56px] sm:h-[72px] rounded-md border border-dashed border-[#D5A66D]/30 bg-[#D5A66D]/[0.04]"
        />
      )}
    </aside>
  );
}
