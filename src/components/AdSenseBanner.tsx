import { useEffect, useRef } from 'react';
import type { Language } from '../config/candidates';
import {
  ensureAdSenseScript,
  isValidAdSenseSetup,
  readAdSenseConfig,
  type AdPlacementKey,
} from '../config/adsense';

interface AdSenseBannerProps {
  placement: AdPlacementKey;
  lang: Language;
  slotIndex: 1 | 2;
  className?: string;
}

export function AdSenseBanner({
  placement,
  lang,
  slotIndex,
  className = '',
}: AdSenseBannerProps) {
  const pushedRef = useRef(false);
  const config = readAdSenseConfig();
  const slotId = config.slotIds[placement];
  const hasLiveAdSense = isValidAdSenseSetup(config.clientId, slotId);

  useEffect(() => {
    if (!hasLiveAdSense || pushedRef.current) return;
    const loaded = ensureAdSenseScript(config.clientId);
    if (!loaded) return;

    try {
      window.adsbygoogle = window.adsbygoogle || [];
      window.adsbygoogle.push({});
      pushedRef.current = true;
    } catch {
      // Ignore AdSense push failures when blocked by content blockers
    }
  }, [config.clientId, hasLiveAdSense]);

  const label = lang === 'hi' ? 'विज्ञापन' : 'Advertisement';
  const reserveLabel =
    lang === 'hi' ? 'प्रायोजित स्थान' : 'Sponsored placement';

  return (
    <aside
      aria-label={`${label} ${slotIndex}`}
      data-testid={`ad-banner-${slotIndex}`}
      data-placement={placement}
      className={`w-full max-w-full ${className}`}
    >
      <div className="bg-[#EFEBE2] border border-[#CFC8BA] rounded-sm px-3 py-2.5 sm:px-4 sm:py-3">
        <div className="flex items-center gap-2.5 mb-2">
          <span className="h-px flex-1 bg-[#D9D3C7]" aria-hidden="true" />
          <span className="text-[9px] font-medium uppercase tracking-[0.22em] text-[#54564D] select-none">
            {label}
          </span>
          <span className="h-px flex-1 bg-[#D9D3C7]" aria-hidden="true" />
        </div>

        {/* Reserved responsive container prevents layout shift on mobile, tablet & desktop */}
        <div className="w-full min-h-[100px] sm:min-h-[90px] flex items-center justify-center overflow-hidden rounded-sm bg-[#E9E4D9]/65 border border-[#D9D3C7]/80">
          {hasLiveAdSense ? (
            <ins
              className="adsbygoogle block w-full min-h-[100px] sm:min-h-[90px]"
              data-ad-client={config.clientId}
              data-ad-slot={slotId}
              data-ad-format="auto"
              data-full-width-responsive="true"
            />
          ) : (
            <div className="px-4 py-3 text-center">
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#596B50] font-medium">
                {reserveLabel}
              </p>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
