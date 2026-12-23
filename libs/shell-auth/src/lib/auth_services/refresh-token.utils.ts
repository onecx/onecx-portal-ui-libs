/**
 * Helpers for reading the expiry claim out of a stored Keycloak refresh token.
 *
 * A refresh token is a JWT whose segments are base64url encoded (RFC 4648 section 5): `-` and `_`
 * instead of `+` and `/`, with padding omitted. `atob` only accepts standard base64, so the payload
 * segment must be translated back and re-padded before it can be decoded. Any input that is not a
 * decodable JWT (wrong segment count, invalid base64url, invalid JSON, or a non-numeric `exp`)
 * yields `undefined` so a corrupt local storage entry cannot take the shell down at start.
 */

/**
 * Decodes one base64url encoded JWT segment and parses it as JSON. Anything that is not standard
 * base64 or not JSON throws; the caller treats that as an undecodable token.
 */
function decodeJwtSegment(segment: string): unknown {
  const base64 = segment.replaceAll('-', '+').replaceAll('_', '/')
  const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=')
  return JSON.parse(atob(padded))
}

/** The largest time value, in milliseconds, a `Date` can represent (ECMAScript 21.4.1.1). */
const MAX_DATE_MS = 8.64e15

/**
 * `exp` has to be a finite number a `Date` can represent. Otherwise formatting it for the log
 * (`toISOString`) throws a RangeError while the shell starts, e.g. for `1e20` or `Infinity`.
 */
function isRepresentableExp(exp: unknown): exp is number {
  return typeof exp === 'number' && Number.isFinite(exp) && Math.abs(exp * 1000) <= MAX_DATE_MS
}

function isJsonObject(decoded: unknown): decoded is Record<string, unknown> {
  return typeof decoded === 'object' && decoded !== null && !Array.isArray(decoded)
}

/**
 * Decodes the payload of a stored refresh token and returns its `exp` claim in seconds, or
 * `undefined` when the token is not a decodable JWT or its `exp` is not a number. Both the header
 * and the payload have to be JSON objects, so a dot-separated string that merely carries a numeric
 * `exp` is not trusted as a JWT.
 */
export function getRefreshTokenExp(refreshToken: string): number | undefined {
  const segments = refreshToken.split('.')
  if (segments.length !== 3) {
    return undefined
  }
  try {
    if (!isJsonObject(decodeJwtSegment(segments[0]))) {
      return undefined
    }
    const payload = decodeJwtSegment(segments[1])
    const exp = isJsonObject(payload) ? payload['exp'] : undefined
    return isRepresentableExp(exp) ? exp : undefined
  } catch {
    return undefined
  }
}

/**
 * A refresh token is unusable when it expired before `now` (in milliseconds) or when it could not
 * be decoded at all (`exp` is `undefined`). An undecodable token is treated like an expired one so
 * the shell starts with a fresh login instead of failing.
 */
export function isStoredRefreshTokenExpired(exp: number | undefined, now: number): boolean {
  return exp === undefined || exp * 1000 < now
}

/** Formats the stored refresh token expiry in seconds for logging, or `unknown` when it is absent. */
export function formatStoredRefreshTokenExpiry(exp: number | undefined): string {
  return exp === undefined ? 'unknown' : new Date(exp * 1000).toISOString()
}
