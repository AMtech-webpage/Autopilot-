export function dispatchMapsQuotaExceeded(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
  }
}

export function isMapsQuotaError(err: unknown): boolean {
  if (!err) return false;
  const record = typeof err === 'object' ? (err as Record<string, unknown>) : null;
  const status = record?.status ?? record?.code;
  if (
    status === 429 ||
    status === '429' ||
    status === 'OVER_QUERY_LIMIT' ||
    status === 'RESOURCE_EXHAUSTED'
  ) {
    return true;
  }

  const message =
    err instanceof Error
      ? err.message
      : typeof record?.message === 'string'
        ? record.message
        : String(err);

  return (
    message.includes('OVER_QUERY_LIMIT') ||
    message.includes('RESOURCE_EXHAUSTED') ||
    message.includes('OverQuotaMapError') ||
    message.includes('QuotaExceededError') ||
    message.includes('429')
  );
}
