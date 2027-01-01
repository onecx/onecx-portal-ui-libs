import { isCssScopeRuleSupported, replaceOptimusPrefix, scopeOptimusCss } from './scope.utils'

const css = '.a { color: red; }'

function scopeRule(scopeId: string): string {
  return `@scope([data-style-id="${scopeId}"][data-no-portal-layout-styles]) to ([data-style-isolation])`
}

function withoutLayoutWhitespace(value: string): string {
  return value.replaceAll(/\s+/g, ' ').trim()
}

function supportScopeRule() {
  vi.stubGlobal('CSSScopeRule', vi.fn())
}

function dropScopeRuleSupport() {
  vi.stubGlobal('CSSScopeRule', undefined)
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('replaceOptimusPrefix', () => {
  const variables = 'a { color: var(--p-color); --p-size: 1px; }'

  it('given a scope id, when the prefix is replaced, then every Optimus variable gets the scope prefix', () => {
    const result = replaceOptimusPrefix(variables, 'p|a')

    expect(result).toBe('a { color: var(--p-a-color); --p-a-size: 1px; }')
  })

  it('given the shell without a scope id, when the prefix is replaced, then the css is unchanged', () => {
    const result = replaceOptimusPrefix(variables, '')

    expect(result).toBe(variables)
  })
})

describe('isCssScopeRuleSupported', () => {
  it('given a browser with CSSScopeRule, when asked, then it is supported', () => {
    supportScopeRule()

    expect(isCssScopeRuleSupported()).toBe(true)
  })

  it('given a browser without CSSScopeRule, when asked, then it is not supported', () => {
    dropScopeRuleSupport()

    expect(isCssScopeRuleSupported()).toBe(false)
  })
})

describe('scopeOptimusCss', () => {
  it.each([
    ['', 'shell-ui'],
    ['p|a', 'p|a'],
  ])('given scope rule support and scope id "%s", when scoped, then the css is in the scope %s', (scopeId, scope) => {
    supportScopeRule()

    const result = scopeOptimusCss(css, scopeId)

    expect(withoutLayoutWhitespace(result)).toBe(`${scopeRule(scope)} { ${css} }`)
  })

  it.each([
    ['', 'shell-ui'],
    ['p|a', 'p|a'],
  ])('given no scope rule support and scope id "%s", when scoped, then the polyfill rule uses %s', (scopeId, scope) => {
    dropScopeRuleSupport()

    const result = scopeOptimusCss(css, scopeId)

    expect(withoutLayoutWhitespace(result)).toBe(`@supports (${scopeRule(scope)}) { ${css} }`)
  })
})
