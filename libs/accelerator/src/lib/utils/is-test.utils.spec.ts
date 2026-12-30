/**
 * The test environment that will be used for testing.
 * The default environment in Jest is a Node.js environment.
 * If you are building a web app, you can use a browser-like environment through jsdom instead.
 *
 * @vitest-environment jsdom
 */

import { isTest } from './is-test.utils'

describe('isTest', () => {
  interface Markers {
    env?: Record<string, string>
    globals?: Record<string, unknown>
  }

  // Calls isTest() with only the given test runner markers, hiding those of the Vitest run executing this spec.
  // Environment variables are stubbed first and restored last, as `vi` needs the Vitest worker global for them.
  function isTestWith({ env = {}, globals = {} }: Markers): boolean {
    const allEnv = { JEST_WORKER_ID: undefined, VITEST: undefined, ...env }
    const allGlobals = { jasmine: undefined, __vitest_worker__: undefined, ...globals }
    Object.entries(allEnv).forEach(([name, value]) => vi.stubEnv(name, value))
    try {
      Object.entries(allGlobals).forEach(([name, value]) => vi.stubGlobal(name, value))
      return isTest()
    } finally {
      vi.unstubAllGlobals()
      vi.unstubAllEnvs()
    }
  }

  it('returns true under Vitest', () => {
    expect(isTest()).toBe(true)
  })

  it('returns true when the VITEST environment variable is set', () => {
    expect(isTestWith({ env: { VITEST: 'true' } })).toBe(true)
  })

  it('returns true in Vitest browser mode, where process is absent', () => {
    expect(isTestWith({ globals: { __vitest_worker__: {}, process: undefined } })).toBe(true)
  })

  it('returns true when jasmine is present', () => {
    expect(isTestWith({ globals: { jasmine: {} } })).toBe(true)
  })

  it('returns true when JEST_WORKER_ID is set', () => {
    expect(isTestWith({ env: { JEST_WORKER_ID: '1' } })).toBe(true)
  })

  it('returns false outside a test runner', () => {
    expect(isTestWith({})).toBe(false)
  })

  it('returns false outside a test runner without process', () => {
    expect(isTestWith({ globals: { process: undefined } })).toBe(false)
  })
})
