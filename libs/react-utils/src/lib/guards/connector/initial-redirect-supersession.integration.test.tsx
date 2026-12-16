import { act, fireEvent, screen, waitFor } from '@testing-library/react'
import {
  deferred,
  initial,
  initialRedirect,
  login,
  mockEvents,
  mockListeners,
  renderApp,
  rescue,
  resetApp,
  testSupersededInitialRedirect,
} from '../../../../test-support/redirect-test-support'
import type { SyncedActivateContext } from './guards-registry'

const testGivenASupersedingShellRouteThenIgnores7 = async () => {
  const verdict = deferred()
  const guard = jest.fn(() => verdict.promise)
  renderApp([initialRedirect, { path: login, guard }])
  await waitFor(() => expect(guard).toHaveBeenCalled())

  act(() => {
    window.history.pushState({}, '', rescue)
    mockListeners[0]({ url: 'sample-app/rescue', isFirst: false })
  })
  expect(await screen.findByTestId('page')).toHaveTextContent(rescue)
  await act(async () => verdict.resolve(false))
  expect(mockEvents).toEqual([])
}

const testGivenAPendingShellCheckIgnoresAn8 = async () => {
  const initialVerdict = deferred()
  const shellVerdict = deferred()
  const initialGuard = jest.fn(() => initialVerdict.promise)
  const shellGuard = jest.fn(({ mode }: SyncedActivateContext) => (mode === 'routerSync' ? shellVerdict.promise : true))
  renderApp([
    { path: initial, guard: initialGuard },
    { path: rescue, guard: shellGuard },
  ])
  await waitFor(() => expect(initialGuard).toHaveBeenCalled())

  act(() => {
    window.history.pushState({}, '', rescue)
    mockListeners[0]({ url: 'sample-app/rescue', isFirst: false })
  })
  await waitFor(() => expect(shellGuard).toHaveBeenCalled())
  await act(async () => initialVerdict.resolve(false))
  expect(mockEvents).toEqual([])
  expect(screen.queryByTestId('page')).not.toBeInTheDocument()
  await act(async () => shellVerdict.resolve(true))
  expect(await screen.findByTestId('page')).toHaveTextContent(rescue)
}

const testGivenAShellNotificationIgnoresAnInitial9 = async () => {
  const initialVerdict = deferred()
  const shellVerdict = deferred()
  const initialGuard = jest.fn(() => initialVerdict.promise)
  const shellGuard = jest.fn(({ mode }: SyncedActivateContext) => (mode === 'routerSync' ? shellVerdict.promise : true))
  renderApp([
    { path: initial, guard: initialGuard },
    { path: rescue, guard: shellGuard },
  ])
  await waitFor(() => expect(initialGuard).toHaveBeenCalled())
  jest.useFakeTimers()

  await act(async () => {
    window.history.pushState({}, '', rescue)
    mockListeners[0]({ url: 'sample-app/rescue', isFirst: false })
    initialVerdict.resolve(false)
  })
  expect(mockEvents).toEqual([])
  await act(async () => {
    jest.runOnlyPendingTimers()
  })
  await act(async () => shellVerdict.resolve(true))
  expect(await screen.findByTestId('page')).toHaveTextContent(rescue)
  expect(mockEvents).toEqual([])
}

const testGivenAPendingInitialGateAndRequests10 = async (
  _name: string,
  guard: () => boolean | Promise<boolean> | { redirectTo: string },
  loginGuard: () => boolean | Promise<boolean> | { redirectTo: string }
) => {
  const initialGuard = jest.fn(() => new Promise<boolean>(() => undefined))
  renderApp([
    { path: initial, guard: initialGuard },
    { path: rescue, guard },
    { path: login, guard: loginGuard },
  ])
  await waitFor(() => expect(initialGuard).toHaveBeenCalled())
  act(() => {
    window.history.pushState({}, '', rescue)
    mockListeners[0]({ url: 'sample-app/rescue', isFirst: false })
  })
  await waitFor(() => expect(mockEvents).toEqual([{ type: 'revertNavigation' }]))
  expect(screen.queryByTestId('page')).not.toBeInTheDocument()
  expect(window.location.pathname).toBe(rescue)
}

const testGivenDeactivationFollowsAnAllowedShellTarget11 = async (kind: string) => {
  const guard = jest.fn(() =>
    kind === 'pending' ? new Promise<boolean>(() => undefined) : Promise.reject(new Error('deactivation failed'))
  )
  renderApp([], { deactivate: guard })
  await screen.findByTestId('page')
  act(() => {
    window.history.pushState({}, '', rescue)
    mockListeners[0]({ url: 'sample-app/rescue', isFirst: false })
  })
  await waitFor(() => expect(screen.getByTestId('page')).toHaveTextContent(rescue))
  expect(guard).toHaveBeenCalled()
}

const testGivenPendingSyncDeactivationStillAppliesAn12 = async () => {
  renderApp([{ path: rescue, guard: () => ({ redirectTo: login }) }], {
    deactivate: ({ mode }) => (mode === 'routerSync' ? new Promise<boolean>(() => undefined) : true),
  })
  await screen.findByTestId('page')
  act(() => {
    window.history.pushState({}, '', rescue)
    mockListeners[0]({ url: 'sample-app/rescue', isFirst: false })
  })
  await waitFor(() => expect(screen.getByTestId('page')).toHaveTextContent(login))
}

const testGivenANewerPendingNavigationThenWaits13 = async () => {
  const first = deferred()
  const newer = deferred()
  const firstGuard = jest.fn(() => first.promise)
  const newerGuard = jest.fn(() => newer.promise)
  renderApp([initialRedirect, { path: login, guard: firstGuard }, { path: rescue, guard: newerGuard }])
  await waitFor(() => expect(firstGuard).toHaveBeenCalled())

  fireEvent.click(screen.getByText('Navigate elsewhere'))
  await waitFor(() => expect(newerGuard).toHaveBeenCalled())
  expect(mockEvents).toEqual([])
  await act(async () => newer.resolve(false))
  await waitFor(() => expect(mockEvents).toEqual([{ type: 'revertNavigation' }]))
  await act(async () => first.resolve(false))
  expect(mockEvents).toHaveLength(1)
  expect(screen.queryByTestId('page')).not.toBeInTheDocument()
}

const testGivenARejectedBrowserTraversalSupersedingThe14 = async () => {
  const verdict = deferred()
  const guard = jest.fn(() => verdict.promise)
  const initialGuard = jest.fn(() => ({ redirectTo: login }))
  renderApp([
    { path: initial, guard: initialGuard },
    { path: login, guard },
    { path: rescue, guard: () => false },
  ])
  await waitFor(() => expect(guard).toHaveBeenCalled())

  await act(async () => {
    window.history.replaceState({}, '', rescue)
    window.dispatchEvent(new PopStateEvent('popstate'))
  })
  await waitFor(() => expect(mockEvents).toEqual([{ type: 'revertNavigation' }]))
  expect(initialGuard).toHaveBeenCalledTimes(2)
  expect(window.location.pathname).toBe(initial)
  expect(screen.queryByTestId('page')).not.toBeInTheDocument()
}

function registerShellFailureTests() {
  it.each<[string, () => boolean | Promise<boolean> | { redirectTo: string }, () => boolean | { redirectTo: string }]>([
    ['invalid redirect', (): { redirectTo: string } => ({ redirectTo: '/outside/login' }), (): boolean => true],
    ['rejected check', (): Promise<never> => Promise.reject(new Error('failed')), (): boolean => true],
    ['denied redirect', (): { redirectTo: string } => ({ redirectTo: login }), (): boolean => false],
    [
      'redirect cycle',
      (): { redirectTo: string } => ({ redirectTo: login }),
      (): { redirectTo: string } => ({ redirectTo: rescue }),
    ],
  ])('given a pending initial gate and %s, requests a Shell revert', testGivenAPendingInitialGateAndRequests10)
}

describe('initial redirect supersession', () => {
  beforeEach(resetApp)
  afterEach(() => jest.useRealTimers())

  it(
    'given a superseding shell route, then ignores the old redirect denial',
    testGivenASupersedingShellRouteThenIgnores7
  )

  it(
    'given a pending Shell check, ignores an older initial denial before the Shell target applies',
    testGivenAPendingShellCheckIgnoresAn8
  )

  it(
    'given a Shell notification, ignores an initial denial before the deferred Shell check starts',
    testGivenAShellNotificationIgnoresAnInitial9
  )

  it.each([rescue, '/app/other-app/page'])(
    'given a newer Shell URL %s, then an unresolved initial redirect cannot overwrite it',
    testSupersededInitialRedirect
  )
})

describe('Shell targets during initial redirects', () => {
  beforeEach(resetApp)
  afterEach(() => jest.useRealTimers())

  registerShellFailureTests()

  it.each(['pending', 'rejected'])(
    'given %s deactivation, follows an allowed Shell target',
    testGivenDeactivationFollowsAnAllowedShellTarget11
  )

  it(
    'given pending sync deactivation, still applies an activation redirect',
    testGivenPendingSyncDeactivationStillAppliesAn12
  )

  it(
    'given a newer pending navigation, then waits for its denial before reverting',
    testGivenANewerPendingNavigationThenWaits13
  )

  it(
    'given a rejected browser traversal superseding the redirect, then reverts the initial route',
    testGivenARejectedBrowserTraversalSupersedingThe14
  )
})
