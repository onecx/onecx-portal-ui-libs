export function formatTokenExpiry(expirySeconds: number | undefined): string {
  return expirySeconds ? new Date(expirySeconds * 1000).toISOString() : 'unknown'
}
