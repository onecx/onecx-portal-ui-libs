import { MAX_REDIRECT_DEPTH } from './guard-redirect'

/** History-state key shared by synced routers participating in a redirect. */
export const REDIRECT_TRAIL_KEY = 'onecxGuardRedirectTrail'

interface RedirectTrailRecord {
  target: unknown
  ancestors: unknown
}

function isRedirectTrailRecord(record: unknown): record is RedirectTrailRecord {
  return !!record && typeof record === 'object' && 'target' in record && 'ancestors' in record
}

function isValidTrail(trail: unknown): trail is string[] {
  return Array.isArray(trail) && trail.length <= MAX_REDIRECT_DEPTH && trail.every((item) => typeof item === 'string')
}

/** Reads a bounded redirect ancestry from the current browser entry. */
export function readRedirectTrail(): string[] {
  const state: unknown = window.history.state
  if (!state || typeof state !== 'object' || !(REDIRECT_TRAIL_KEY in state)) return []
  const record: unknown = state[REDIRECT_TRAIL_KEY]
  if (!isRedirectTrailRecord(record)) return []
  const current = `${window.location.pathname}${window.location.search}${window.location.hash}`
  return record.target === current && isValidTrail(record.ancestors) ? record.ancestors : []
}
