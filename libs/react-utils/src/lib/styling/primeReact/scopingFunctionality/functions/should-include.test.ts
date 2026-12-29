import { shouldInclude } from './index'

describe('shouldInclude', () => {
  it('always includes styles listed in alwaysIncludeStyleIds', () => {
    expect(shouldInclude('keep', '', ['keep'], 'brand')).toBe(true)
  })

  it('includes every style when no prefix filter is set', () => {
    expect(shouldInclude('any', 'a{}', [])).toBe(true)
  })

  it('includes a style only when it declares a variable with the prefix filter', () => {
    expect(shouldInclude('theme', ':root { --brand-color: red; }', [], 'brand')).toBe(true)
    expect(shouldInclude('theme', ':root { --other-color: red; }', [], 'brand')).toBe(false)
  })
})
