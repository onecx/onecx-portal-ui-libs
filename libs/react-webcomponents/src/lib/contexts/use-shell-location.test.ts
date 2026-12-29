import { act, renderHook } from '@testing-library/react'
import { base, mockListeners, resetScopingFixture } from '../../../test-support/synced-location-scoping.fixture'
import { sharedLogger } from '../../../test-support/router-module-mocks'
import { CurrentLocationTopic } from '@onecx/integration-interface'
import { NavigationActivity } from './navigation-activity'
import { readBrowserEntry } from './browser-entry'
import { useShellLocation } from './use-shell-location'
import type { SyncedShellGuard } from './syncedNavigation'

type ShellOptions = Parameters<typeof useShellLocation>[0]

const redirectingShell: SyncedShellGuard = async () => ({ redirectTo: `${base}/other` })

function createOptions(overrides: Partial<ShellOptions>): ShellOptions {
  const location = { pathname: base, search: '', hash: '', state: null, key: 'initial' }
  return {
    topic: new CurrentLocationTopic(),
    appBase: { current: base },
    knownUrl: { current: readBrowserEntry().url },
    observedEntry: { current: readBrowserEntry() },
    appliedLocation: { current: location as ShellOptions['appliedLocation']['current'] },
    latestRequest: { current: 0 },
    guards: { current: [{ guard: redirectingShell }] },
    redirectBasePath: base,
    readLocation: () => location as ReturnType<ShellOptions['readLocation']>,
    toShellUrl: (url: string) => url,
    deferLocation: () => false,
    applyLocation: jest.fn(),
    redirect: jest.fn(async () => 'applied' as const),
    readRedirectTrail: () => [],
    shellState: {},
    notifyRequest: jest.fn(),
    notifyFailure: jest.fn(),
    activity: new NavigationActivity(),
    ...overrides,
  }
}

/** Simulates a Shell notification for the browser URL `${base}/private`, then runs the scheduled retry. */
async function notifyShellPrivate() {
  window.history.pushState({ shell: true }, '', `${base}/private`)
  await act(async () => {
    mockListeners.forEach((listener) => listener({ url: 'sample-app/private', isFirst: false }))
    jest.advanceTimersByTime(0)
    await Promise.resolve()
  })
}

async function flushAsync() {
  await act(async () => {
    for (let i = 0; i < 5; i++) await Promise.resolve()
  })
}

beforeEach(() => {
  resetScopingFixture()
  sharedLogger.error.mockClear()
})

describe('useShellLocation shell redirects', () => {
  it('given a Shell guard throws, logs the guard failure and does not apply the Shell location', async () => {
    const failure = new Error('shell guard broke')
    const options = createOptions({
      guards: {
        current: [
          {
            guard: () => {
              throw failure
            },
          },
        ],
      },
    })
    renderHook(() => useShellLocation(options))

    await notifyShellPrivate()
    await flushAsync()

    expect(sharedLogger.error).toHaveBeenCalledWith('Shell guard failed:', failure)
    expect(options.applyLocation).not.toHaveBeenCalled()
  })

  it('given the redirect throws synchronously, reports the failed Shell request', async () => {
    const options = createOptions({
      redirect: jest.fn(() => {
        throw new Error('redirect threw')
      }),
    })
    renderHook(() => useShellLocation(options))

    await notifyShellPrivate()
    await flushAsync()

    expect(options.redirect).toHaveBeenCalledTimes(1)
    expect(sharedLogger.error).toHaveBeenCalledWith('Shell redirect failed:', expect.any(Error))
    expect(options.notifyFailure).toHaveBeenCalledTimes(1)
  })

  it('given the redirect outcome rejects, reports the failed Shell request', async () => {
    const failure = new Error('redirect rejected')
    const options = createOptions({ redirect: jest.fn(() => Promise.reject(failure)) })
    renderHook(() => useShellLocation(options))

    await notifyShellPrivate()
    await flushAsync()

    expect(sharedLogger.error).toHaveBeenCalledWith('Shell redirect failed:', failure)
    expect(options.notifyFailure).toHaveBeenCalled()
  })

  it('given the browser moved on before a pending Shell redirect is denied, does not report its failure', async () => {
    let settle: (outcome: 'denied') => void = () => undefined
    const options = createOptions({
      redirect: jest.fn(() => new Promise<'denied'>((resolve) => (settle = resolve))),
    })
    renderHook(() => useShellLocation(options))

    await notifyShellPrivate()
    expect(options.redirect).toHaveBeenCalledTimes(1)
    window.history.pushState({}, '', `${base}/list`)
    await act(async () => settle('denied'))
    await flushAsync()

    expect(options.notifyFailure).not.toHaveBeenCalled()
  })
})

describe('useShellLocation subscription cleanup', () => {
  it('given its retry and follow handlers are still registered, clears them on unmount', () => {
    const options = createOptions({})
    const { unmount } = renderHook(() => useShellLocation(options))
    expect(options.shellState.retry).toEqual(expect.any(Function))
    expect(options.shellState.followChanged).toEqual(expect.any(Function))

    unmount()

    expect(options.shellState.retry).toBeUndefined()
    expect(options.shellState.followChanged).toBeUndefined()
    expect(mockListeners).toHaveLength(0)
  })

  it('given another subscriber replaced the handlers, keeps them on unmount', () => {
    const options = createOptions({})
    const { unmount } = renderHook(() => useShellLocation(options))
    const replacedRetry = jest.fn()
    options.shellState.retry = replacedRetry

    unmount()

    expect(options.shellState.retry).toBe(replacedRetry)
    expect(options.shellState.followChanged).toBeUndefined()
  })

  it('given another subscriber replaced only the follow handler, keeps it on unmount', () => {
    const options = createOptions({})
    const { unmount } = renderHook(() => useShellLocation(options))
    const replacedFollow = jest.fn()
    options.shellState.followChanged = replacedFollow

    unmount()

    expect(options.shellState.retry).toBeUndefined()
    expect(options.shellState.followChanged).toBe(replacedFollow)
  })
})
