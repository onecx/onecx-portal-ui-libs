import { normalizeForHash } from './index'

describe('normalizeForHash', () => {
  it('removes comments and collapses whitespace', () => {
    expect(normalizeForHash('a { color: red; /* note */ }\n\n b {}', true)).toBe('a { color: red; } b {}')
  })

  it('removes empty and adjacent comments', () => {
    expect(normalizeForHash('a/**/b/* x *//* y */c', true)).toBe('abc')
  })

  it('keeps an unterminated comment unchanged', () => {
    expect(normalizeForHash('a /* open', true)).toBe('a /* open')
  })

  it('returns the input untouched when normalization is disabled', () => {
    expect(normalizeForHash('a /* x */  b', false)).toBe('a /* x */  b')
  })

  it('handles many unterminated comment openers in linear time', () => {
    const input = '/* x '.repeat(50000)
    expect(normalizeForHash(input, true)).toBe(input.trim())
  })
})
