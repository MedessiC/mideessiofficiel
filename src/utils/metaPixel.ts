export const META_PIXEL_ID = '1196536839526928';

type FbqFn = (
  command: 'init' | 'track' | 'trackCustom',
  eventNameOrId: string,
  params?: Record<string, unknown>,
  options?: { eventID?: string },
) => void;

function getFbq(): FbqFn | null {
  if (typeof window === 'undefined') return null;
  const candidate = (window as Window & { fbq?: FbqFn }).fbq;
  return typeof candidate === 'function' ? candidate : null;
}

export function trackMetaPageView(): void {
  const fbq = getFbq();
  if (!fbq) return;
  fbq('track', 'PageView');
}

export function trackMetaViewContent(params: {
  contentId: string;
  contentName: string;
  value: number;
  currency?: string;
}): void {
  const fbq = getFbq();
  if (!fbq) return;
  fbq('track', 'ViewContent', {
    content_ids: [params.contentId],
    content_name: params.contentName,
    content_type: 'product',
    value: params.value,
    currency: params.currency || 'XOF',
  });
}

export function trackMetaInitiateCheckout(params: {
  contentId: string;
  contentName: string;
  value: number;
  currency?: string;
}): void {
  const fbq = getFbq();
  if (!fbq) return;
  fbq('track', 'InitiateCheckout', {
    content_ids: [params.contentId],
    content_name: params.contentName,
    content_type: 'product',
    num_items: 1,
    value: params.value,
    currency: params.currency || 'XOF',
  });
}

export function trackMetaPurchaseOnce(params: {
  reference: string;
  contentId: string;
  contentName: string;
  value: number;
  currency?: string;
}): void {
  const cleanRef = (params.reference || '').trim().toUpperCase();
  if (!cleanRef) return;

  const storageKey = `meta_pixel_purchase_${cleanRef}`;
  try {
    if (localStorage.getItem(storageKey) === '1') {
      return;
    }
  } catch {
    // Ignore storage access errors
  }

  const fbq = getFbq();
  if (!fbq) return;

  fbq(
    'track',
    'Purchase',
    {
      content_ids: [params.contentId],
      content_name: params.contentName,
      content_type: 'product',
      num_items: 1,
      value: params.value,
      currency: params.currency || 'XOF',
      order_id: cleanRef,
    },
    { eventID: cleanRef },
  );

  try {
    localStorage.setItem(storageKey, '1');
  } catch {
    // Ignore storage write errors
  }
}
