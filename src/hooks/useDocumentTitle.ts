import { useEffect } from 'react';
import { BRAND } from '@/src/constants/brand';

export function useDocumentTitle(pageTitle?: string) {
  useEffect(() => {
    document.title = pageTitle ? `${pageTitle} · ${BRAND.name}` : `${BRAND.name} — ${BRAND.tagline}`;
  }, [pageTitle]);
}
