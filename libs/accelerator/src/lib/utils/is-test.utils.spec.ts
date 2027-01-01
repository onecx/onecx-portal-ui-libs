/**
 * @vitest-environment jsdom
 */

import { isTest } from './is-test.utils'

// Hides the markers of the Vitest run that executes this spec and sets only the given variables.
// Environment variables are stubbed first and restored last, as `vi` needs the Vitest worker global for them.
function hideTestRunnerMarkers(env: { JEST_WORKER_ID?: string; VITEST?: string } = {}): void {
  vi.stubEnv('JEST_WORKER_ID', env.JEST_WORKER_ID)
  vi.stubEnv('VITEST', env.VITEST)
  vi.stubGlobal('jasmine', undefined)
  vi.stubGlobal('__vitest_worker__', undefined)
}

function restoreTestRunnerMarkers(): void {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
}

// The markers are restored before the caller asserts, as `expect` needs them.
function detectAndRestore(): boolean {
  const result = isTest()
  restoreTestRunnerMarkers()
  return result
}

describe('isTest', () => {
  afterEach(restoreTestRunnerMarkers)

  it('given the Vitest run of this spec, when isTest is called, then it returns true', () => {
    expect(isTest()).toBe(true)
  })

  it('given only JEST_WORKER_ID, when isTest is called, then it returns true', () => {
    hideTestRunnerMarkers({ JEST_WORKER_ID: '1' })

    expect(detectAndRestore()).toBe(true)
  })

  it('given only the VITEST variable, when isTest is called, then it returns true', () => {
    hideTestRunnerMarkers({ VITEST: 'true' })

    expect(detectAndRestore()).toBe(true)
  })

  it('given only the jasmine global, when isTest is called, then it returns true', () => {
    hideTestRunnerMarkers()
    vi.stubGlobal('jasmine', {})

    expect(detectAndRestore()).toBe(true)
  })

  it('given only the Vitest worker global, when isTest is called, then it returns true', () => {
    hideTestRunnerMarkers()
    vi.stubGlobal('__vitest_worker__', {})

    expect(detectAndRestore()).toBe(true)
  })

  it('given Vitest browser mode without process, when isTest is called, then it returns true', () => {
    hideTestRunnerMarkers()
    vi.stubGlobal('__vitest_worker__', {})
    vi.stubGlobal('process', undefined)

    expect(detectAndRestore()).toBe(true)
  })

  it('given no test runner marker, when isTest is called, then it returns false', () => {
    hideTestRunnerMarkers()

    expect(detectAndRestore()).toBe(false)
  })

  it('given no test runner marker and no process, when isTest is called, then it returns false', () => {
    hideTestRunnerMarkers()
    vi.stubGlobal('process', undefined)

    expect(detectAndRestore()).toBe(false)
  })

  // A bundler's browser shim can define `process` without `env`.
  it('given a process shim without env, when isTest is called, then it returns false', () => {
    hideTestRunnerMarkers()
    vi.stubGlobal('process', {})

    expect(detectAndRestore()).toBe(false)
  })
})
