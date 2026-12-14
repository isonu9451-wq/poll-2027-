export type AdPlacementKey = 'below-top-3' | 'between-remaining-rows';

export interface AdSenseConfig {
  clientId: string;
  slotIds: Record<AdPlacementKey, string>;
}

const ADSENSE_SCRIPT_SRC_BASE =
  'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js';

declare global {
  interface Window {
    adsbygoogle?: Array<Record<string, unknown>>;
    __janmatAdSenseScriptClient?: string;
  }
}

export function readAdSenseConfig(
  env: Record<string, string | undefined> = import.meta.env ?? {},
): AdSenseConfig {
  const clientId = (env.VITE_ADSENSE_CLIENT_ID ?? '').trim();
  const slot1 = (env.VITE_ADSENSE_SLOT_1 ?? '').trim();
  const slot2 = (env.VITE_ADSENSE_SLOT_2 ?? '').trim();

  return {
    clientId,
    slotIds: {
      'below-top-3': slot1,
      'between-remaining-rows': slot2,
    },
  };
}

export function isValidAdSenseSetup(clientId: string, slotId: string): boolean {
  return clientId.startsWith('ca-pub-') && slotId.length > 0;
}

export function buildAdSenseScriptSrc(clientId: string): string {
  return `${ADSENSE_SCRIPT_SRC_BASE}?client=${encodeURIComponent(clientId)}`;
}

/**
 * Ensures the Google AdSense script tag is loaded at most once across the entire
 * document, avoiding duplicate script tags across placements or re-renders.
 */
export function ensureAdSenseScript(clientId: string): boolean {
  if (typeof document === 'undefined' || !clientId.startsWith('ca-pub-')) {
    return false;
  }

  const existing = document.querySelector(
    'script[data-janmat-adsense="true"], script[src*="pagead2.googlesyndication.com/pagead/js/adsbygoogle.js"]',
  );
  if (existing || window.__janmatAdSenseScriptClient === clientId) {
    return true;
  }

  const script = document.createElement('script');
  script.async = true;
  script.crossOrigin = 'anonymous';
  script.src = buildAdSenseScriptSrc(clientId);
  script.dataset.janmatAdsense = 'true';
  document.head.appendChild(script);
  window.__janmatAdSenseScriptClient = clientId;
  return true;
}

/**
 * Returns the zero-based index in the remaining candidates list (#4+) after which
 * the second banner should be inserted so it sits cleanly between rows.
 */
export function getInFeedAdBreakIndex(remainingCount: number): number {
  if (remainingCount < 2) return -1;
  if (remainingCount === 2) return 0;
  return Math.ceil(remainingCount / 2) - 1;
}
