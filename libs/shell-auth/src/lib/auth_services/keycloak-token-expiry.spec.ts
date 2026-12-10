import { formatTokenExpiry } from './keycloak-token-expiry'

describe('formatTokenExpiry', () => {
  it('given an expiry in epoch seconds, when formatting, then the ISO timestamp is returned', () => {
    expect(formatTokenExpiry(1_700_000_000)).toBe('2023-11-14T22:13:20.000Z')
  })

  it('given no expiry, when formatting, then unknown is returned', () => {
    expect(formatTokenExpiry(undefined)).toBe('unknown')
  })
})
