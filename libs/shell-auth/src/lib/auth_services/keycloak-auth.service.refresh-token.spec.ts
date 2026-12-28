import {
  buildKeycloakService,
  kc,
  KC_ID_TOKEN_LS,
  KC_REFRESH_TOKEN_LS,
  KC_TOKEN_LS,
  resetKeycloakMocks,
} from './keycloak-auth.test-helpers'
import { getRefreshTokenExp, isStoredRefreshTokenExpired, formatStoredRefreshTokenExpiry } from './refresh-token.utils'
import { KeycloakAuthService } from './keycloak-auth.service'

// The test tokens are built at runtime (not hardcoded literals) so no secret-looking token appears in the source.
const JWT_HEADER_SEGMENT = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' }), 'utf8').toString('base64url')
const JWT_SIGNATURE_SEGMENT = 'signature'

function base64UrlSegment(payloadJson: string): string {
  return Buffer.from(payloadJson, 'utf8').toString('base64url')
}

function buildJwt(payload: Record<string, unknown> | string): string {
  return `${JWT_HEADER_SEGMENT}.${base64UrlSegment(typeof payload === 'string' ? payload : JSON.stringify(payload))}.${JWT_SIGNATURE_SEGMENT}`
}

// Payload encodes to a base64url segment that contains '_' (RFC 4648 section 5).
const REFRESH_TOKEN_WITH_SPECIALS = buildJwt({ exp: 4102444800, sub: 'user-1', name: 'Zoë ☃ ?>?' })
// Valid, unexpired token whose payload encodes to a plain base64url segment (no '-', no '_').
const REFRESH_TOKEN_VALID = buildJwt({ exp: 4102444800, sub: 'user-1' })
// Expired in the past (exp = 1970).
const REFRESH_TOKEN_EXPIRED = buildJwt({ exp: 1, sub: 'user-1' })
// Decodable payload (an empty object) that carries no numeric exp claim.
const REFRESH_TOKEN_WITHOUT_EXP = buildJwt({})
// Payload is not valid JSON, so the stored value cannot be a decodable jwt.
const REFRESH_TOKEN_INVALID_JSON = buildJwt('{not-json')
// Exactly two dot-separated segments: a valid payload but the wrong JWT segment count.
const REFRESH_TOKEN_MISSING_SEGMENT = `${JWT_HEADER_SEGMENT}.${base64UrlSegment(JSON.stringify({ exp: 4102444800, sub: 'user-1' }))}`
// Three dot-separated segments, but the header is not a JSON object: not a shaped JWT.
const REFRESH_TOKEN_UNSHAPED_HEADER = `a.${base64UrlSegment(JSON.stringify({ exp: 4102444800 }))}.b`
// Three dot-separated segments whose header is a JSON object, but whose payload is not one.
const REFRESH_TOKEN_UNSHAPED_PAYLOAD = `${JWT_HEADER_SEGMENT}.${base64UrlSegment('"not-an-object"')}.b`
// Three dot-separated segments whose header and payload are JSON objects, but whose payload has no `exp`.
const REFRESH_TOKEN_EXP_NOT_A_NUMBER = `${JWT_HEADER_SEGMENT}.${base64UrlSegment(
  JSON.stringify({ exp: '2099-12-31', sub: 'user-1' })
)}.b`
// Three dot-separated segments whose header is a JSON object, but whose payload has a `null` `exp`.
const REFRESH_TOKEN_NULL_EXP = `${JWT_HEADER_SEGMENT}.${base64UrlSegment(
  JSON.stringify({ exp: null, sub: 'user-1' })
)}.b`
// `exp` beyond the range a Date can represent: formatting it with toISOString() would throw a RangeError.
const REFRESH_TOKEN_EXP_OUT_OF_RANGE = buildJwt('{"exp":1e20,"sub":"user-1"}')
// `1e999` parses to Infinity, which a Date cannot represent either.
const REFRESH_TOKEN_EXP_INFINITE = buildJwt('{"exp":1e999,"sub":"user-1"}')
// Three dot-separated segments whose header is a JSON object, but whose payload has an `exp` object.
const REFRESH_TOKEN_OBJECT_EXP = `${JWT_HEADER_SEGMENT}.${base64UrlSegment(
  JSON.stringify({ exp: { from: 0 }, sub: 'user-1' })
)}.b`

function storeTokens(refreshToken: string): void {
  localStorage.setItem(KC_TOKEN_LS, 'stored-token')
  localStorage.setItem(KC_ID_TOKEN_LS, 'stored-id-token')
  localStorage.setItem(KC_REFRESH_TOKEN_LS, refreshToken)
}

function firstInitOptions(): unknown {
  return kc()?.init.mock.calls[0]?.[0]
}

describe('KeycloakAuthService init with a reusable stored refresh token', () => {
  let service: KeycloakAuthService

  beforeEach(() => {
    resetKeycloakMocks()
    service = buildKeycloakService()
  })

  it('given a stored refresh token whose payload encodes to base64url containing _, when init() runs, then the stored tokens are passed to keycloak.init', async () => {
    storeTokens(REFRESH_TOKEN_WITH_SPECIALS)

    await service.init()

    expect(firstInitOptions()).toMatchObject({
      token: 'stored-token',
      idToken: 'stored-id-token',
      refreshToken: REFRESH_TOKEN_WITH_SPECIALS,
    })
  })

  it('given a stored refresh token that is valid and not expired, when init() runs, then the stored tokens are passed to keycloak.init', async () => {
    storeTokens(REFRESH_TOKEN_VALID)

    await service.init()

    expect(firstInitOptions()).toMatchObject({
      token: 'stored-token',
      idToken: 'stored-id-token',
      refreshToken: REFRESH_TOKEN_VALID,
    })
  })
})

const TOKENS_REMOVED = 'when init() runs, then the stored tokens are removed'
const TOKENS_REMOVED_AND_INIT_CALLED_WITHOUT_TOKENS =
  'when init() runs, then the stored tokens are removed and keycloak.init is called without tokens'

// One row per unusable stored refresh token: what makes it unusable, the outcome it leads to, and the
// token stored under the refresh token key. Every row asserts that all three stored tokens are removed
// from local storage. The two outcomes differ only in whether keycloak.init is also asserted to have
// been called without tokens, so that is derived from the outcome instead of forming a fourth column.
const UNUSABLE_REFRESH_TOKEN_CASES: [string, string, string][] = [
  ['that is not a decodable jwt', TOKENS_REMOVED_AND_INIT_CALLED_WITHOUT_TOKENS, 'not-a-jwt'],
  ['that decodes but has no numeric exp', TOKENS_REMOVED, REFRESH_TOKEN_WITHOUT_EXP],
  ['that is not a three-segment jwt', TOKENS_REMOVED, REFRESH_TOKEN_MISSING_SEGMENT],
  ['whose header is not a json object', TOKENS_REMOVED_AND_INIT_CALLED_WITHOUT_TOKENS, REFRESH_TOKEN_UNSHAPED_HEADER],
  ['whose payload is not a json object', TOKENS_REMOVED, REFRESH_TOKEN_UNSHAPED_PAYLOAD],
  ['whose exp is not a number', TOKENS_REMOVED, REFRESH_TOKEN_EXP_NOT_A_NUMBER],
  ['whose exp is null', TOKENS_REMOVED, REFRESH_TOKEN_NULL_EXP],
  ['whose exp is an object', TOKENS_REMOVED, REFRESH_TOKEN_OBJECT_EXP],
  ['whose exp is beyond the range of a date', TOKENS_REMOVED, REFRESH_TOKEN_EXP_OUT_OF_RANGE],
  ['whose exp is infinite', TOKENS_REMOVED, REFRESH_TOKEN_EXP_INFINITE],
  ['whose payload is not valid json', TOKENS_REMOVED, REFRESH_TOKEN_INVALID_JSON],
  ['that is expired', TOKENS_REMOVED, REFRESH_TOKEN_EXPIRED],
]

describe('KeycloakAuthService init with an unusable stored refresh token', () => {
  let service: KeycloakAuthService

  beforeEach(() => {
    resetKeycloakMocks()
    service = buildKeycloakService()
  })

  it.each(UNUSABLE_REFRESH_TOKEN_CASES)('given a stored refresh token %s, %s', async (scenario, outcome, token) => {
    storeTokens(token)

    await service.init()

    expect(localStorage.getItem(KC_TOKEN_LS)).toBeNull()
    expect(localStorage.getItem(KC_ID_TOKEN_LS)).toBeNull()
    expect(localStorage.getItem(KC_REFRESH_TOKEN_LS)).toBeNull()
    if (outcome === TOKENS_REMOVED_AND_INIT_CALLED_WITHOUT_TOKENS) {
      expect(firstInitOptions()).toMatchObject({
        token: undefined,
        idToken: undefined,
        refreshToken: undefined,
      })
    }
  })
})

describe('getRefreshTokenExp', () => {
  it('given a jwt with a json object payload, then the exp claim is returned in seconds', () => {
    expect(getRefreshTokenExp(REFRESH_TOKEN_VALID)).toBe(4102444800)
  })

  it('given a payload whose exp is not a number, then no expiry is reported', () => {
    expect(getRefreshTokenExp(REFRESH_TOKEN_EXP_NOT_A_NUMBER)).toBeUndefined()
    expect(getRefreshTokenExp(REFRESH_TOKEN_NULL_EXP)).toBeUndefined()
    expect(getRefreshTokenExp(REFRESH_TOKEN_OBJECT_EXP)).toBeUndefined()
    expect(getRefreshTokenExp(REFRESH_TOKEN_WITHOUT_EXP)).toBeUndefined()
  })

  it('given an exp that a date cannot represent, then no expiry is reported', () => {
    expect(getRefreshTokenExp(REFRESH_TOKEN_EXP_OUT_OF_RANGE)).toBeUndefined()
    expect(getRefreshTokenExp(REFRESH_TOKEN_EXP_INFINITE)).toBeUndefined()
  })

  it('given a payload that is not a json object, then no expiry is reported', () => {
    expect(getRefreshTokenExp(REFRESH_TOKEN_UNSHAPED_PAYLOAD)).toBeUndefined()
  })

  it('given a token that is not a three segment jwt, then no expiry is reported', () => {
    expect(getRefreshTokenExp('')).toBeUndefined()
    expect(getRefreshTokenExp('not-a-jwt')).toBeUndefined()
    expect(getRefreshTokenExp(REFRESH_TOKEN_MISSING_SEGMENT)).toBeUndefined()
  })

  it('given a header that is not a json object, then no expiry is reported', () => {
    expect(getRefreshTokenExp(REFRESH_TOKEN_UNSHAPED_HEADER)).toBeUndefined()
    // A JSON `null` is still not a JSON object.
    expect(
      getRefreshTokenExp(`${base64UrlSegment('null')}.${base64UrlSegment(JSON.stringify({ exp: 1 }))}.b`)
    ).toBeUndefined()
  })

  it('given a header that is a json array, then no expiry is reported', () => {
    const token = `${base64UrlSegment('[]')}.${base64UrlSegment(JSON.stringify({ exp: 4102444800 }))}.b`

    expect(getRefreshTokenExp(token)).toBeUndefined()
  })

  it('given a segment that is not decodable, then no expiry is reported', () => {
    expect(getRefreshTokenExp(REFRESH_TOKEN_INVALID_JSON)).toBeUndefined()
    expect(getRefreshTokenExp(`${JWT_HEADER_SEGMENT}.!!!.b`)).toBeUndefined()
    expect(getRefreshTokenExp(`a.${base64UrlSegment(JSON.stringify({ exp: 1 }))}.b`)).toBeUndefined()
  })
})

describe('isStoredRefreshTokenExpired', () => {
  it('given an exp that is undefined, then the token counts as expired', () => {
    expect(isStoredRefreshTokenExpired(undefined, 0)).toBe(true)
  })

  it.each([
    ['expired before now', 0, true],
    ['expiring exactly now', 1, false],
    ['still valid', 2, false],
  ])('given the token %s, then expiry is %s', (_name, exp, expected) => {
    expect(isStoredRefreshTokenExpired(exp, 1000)).toBe(expected)
  })
})

describe('formatStoredRefreshTokenExpiry', () => {
  it('given an exp, then it is formatted as an ISO date', () => {
    expect(formatStoredRefreshTokenExpiry(1)).toBe('1970-01-01T00:00:01.000Z')
  })

  it('given no exp, then the expiry is reported as unknown', () => {
    expect(formatStoredRefreshTokenExpiry(undefined)).toBe('unknown')
  })
})
