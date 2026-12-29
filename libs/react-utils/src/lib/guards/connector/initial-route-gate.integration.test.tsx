import { mockEvents, mockListeners } from '../../../../test-support/initial-gate-mocks'
import { act, render, screen, waitFor } from '@testing-library/react'
import { StrictMode, Suspense, type Context, type ReactNode } from 'react'
import type { ReplaySubject } from 'rxjs'
import { useLocation } from 'react-router'
import { AppStateContext } from '@onecx/react-integration-interface'
import { SyncedRouterProvider } from '@onecx/react-webcomponents'
import type { MfeInfo } from '@onecx/integration-interface'
import type { PreRegisteredCanActivateGuard } from './can-activate-registration.model'
import type { SyncedActivateContext } from './guards-registry'
import { GuardsConnector } from './guards-connector'
import { GUARD_MODE } from '../model/guard-navigation.model'
import { createSampleMfe } from '../../../../test-support/sample-mfe'
import { resetBrowserLocation } from '../../../../test-support/browser-location'

const TestAppStateContext = AppStateContext as unknown as Context<{ currentMfe$: ReplaySubject<MfeInfo> }>
const base = '/app/sample-app'
const initial = `${base}/protected`
function deferredVerdict() {
  let resolve!: (value: boolean) => void
  const promise = new Promise<boolean>((complete) => {
    resolve = complete
  })
  return { promise, resolve }
}
function Page() {
  const location = useLocation()
  return <output data-testid="page">{location.pathname}</output>
}
function renderGate(
  guards: readonly PreRegisteredCanActivateGuard[],
  options: { entrypoint?: 'app' | 'remote'; children?: ReactNode } = {}
) {
  const currentMfe$ = createSampleMfe('sample-app')
  return render(
    <StrictMode>
      <TestAppStateContext.Provider value={{ currentMfe$ }}>
        <SyncedRouterProvider entrypoint={options.entrypoint ?? 'app'}>
          <GuardsConnector canActivateGuards={guards}>{options.children ?? <Page />}</GuardsConnector>
        </SyncedRouterProvider>
      </TestAppStateContext.Provider>
    </StrictMode>
  )
}

interface TraversalScenario {
  allowed: boolean
  target: string
  expected?: string
  checks: number
}

function traverseTo(target: string) {
  window.history.replaceState({}, '', target)
  window.dispatchEvent(new PopStateEvent('popstate'))
}

function resetGate() {
  mockListeners.length = 0
  mockEvents.length = 0
  resetBrowserLocation(initial)
}

const testGivenAPendingRouteTreeGuardWhen1 = async () => {
  const verdict = deferredVerdict()
  const guard = jest.fn(() => verdict.promise)
  renderGate([{ routes: [{ path: 'protected', handle: { onecx: { canActivate: guard } } }], basename: base }])

  await waitFor(() => expect(guard).toHaveBeenCalled())
  expect(screen.queryByTestId('page')).not.toBeInTheDocument()
  await act(async () => verdict.resolve(true))
  expect(await screen.findByTestId('page')).toHaveTextContent(initial)
  expect(mockEvents).toEqual([])
}

const testGivenAPendingGuardWhenItDenies2 = async () => {
  const verdict = deferredVerdict()
  const guard = jest.fn(() => verdict.promise)
  renderGate([{ path: initial, guard }])

  await waitFor(() => expect(guard).toHaveBeenCalled())
  expect(screen.queryByTestId('page')).not.toBeInTheDocument()
  await act(async () => verdict.resolve(false))
  await waitFor(() => expect(mockEvents).toEqual([{ type: 'revertNavigation' }]))
  expect(screen.queryByTestId('page')).not.toBeInTheDocument()
}

const testGivenAnInitialRouteTreeGuardThat3 = async (_scenario: string, guard: () => boolean | Promise<boolean>) => {
  renderGate([{ routes: [{ path: 'protected', handle: { onecx: { canActivate: guard } } }], basename: base }])

  await waitFor(() => expect(mockEvents).toEqual([{ type: 'revertNavigation' }]))
  expect(screen.queryByTestId('page')).not.toBeInTheDocument()
}

const testGivenASupersededInitialRouteWhenIts4 = async () => {
  const oldVerdict = deferredVerdict()
  const newVerdict = deferredVerdict()
  const oldGuard = jest.fn(() => oldVerdict.promise)
  const newGuard = jest.fn(() => newVerdict.promise)
  renderGate([
    { path: initial, guard: oldGuard },
    { path: `${base}/next`, guard: newGuard },
  ])

  await waitFor(() => expect(oldGuard).toHaveBeenCalled())
  act(() => {
    window.history.pushState({ navigationId: 2 }, '', `${base}/next`)
    mockListeners[0]({ url: 'sample-app/next', isFirst: false })
    oldVerdict.resolve(false)
  })
  await waitFor(() => expect(newGuard).toHaveBeenCalled())
  expect(mockEvents).toEqual([])
  expect(screen.queryByTestId('page')).not.toBeInTheDocument()
  await act(async () => newVerdict.resolve(true))
  expect(await screen.findByTestId('page')).toHaveTextContent(`${base}/next`)
}

const testGivenAnAcceptedBrowserTraversalWhenThe5 = async () => {
  const oldVerdict = deferredVerdict()
  const oldGuard = jest.fn(() => oldVerdict.promise)
  renderGate([{ path: initial, guard: oldGuard }])
  await waitFor(() => expect(oldGuard).toHaveBeenCalled())

  await act(async () => {
    window.history.replaceState({}, '', `${base}/next`)
    window.dispatchEvent(new PopStateEvent('popstate'))
  })
  expect(await screen.findByTestId('page')).toHaveTextContent(`${base}/next`)
  await act(async () => oldVerdict.resolve(false))

  expect(mockEvents).toEqual([])
}

const testGivenAPendingNameTraversalAStale6 = async ({ allowed, target, expected, checks }: TraversalScenario) => {
  const old = deferredVerdict()
  const traversal = deferredVerdict()
  const initialGuard = jest.fn().mockReturnValueOnce(old.promise).mockResolvedValue(true)
  const guard = jest.fn(({ mode }: SyncedActivateContext) =>
    mode === GUARD_MODE.NAVIGATION_REQUESTED ? traversal.promise : initialGuard()
  )
  renderGate([{ path: '/*', guard }])
  await waitFor(() => expect(initialGuard).toHaveBeenCalled())
  act(() => traverseTo(target))
  await waitFor(() =>
    expect(guard).toHaveBeenCalledWith(expect.objectContaining({ mode: GUARD_MODE.NAVIGATION_REQUESTED }))
  )
  await act(async () => old.resolve(false))
  expect(mockEvents).toEqual([])
  await act(async () => traversal.resolve(allowed))
  await waitFor(() => expect(screen.queryByTestId('page')?.textContent).toBe(expected))
  expect(initialGuard).toHaveBeenCalledTimes(checks)
  expect(mockEvents).toEqual([])
}

const testGivenAnInitialDenialWhenTheShell7 = async () => {
  renderGate([{ path: initial, guard: () => false }])

  await waitFor(() => expect(mockEvents).toEqual([{ type: 'revertNavigation' }]))
  expect(screen.queryByTestId('page')).not.toBeInTheDocument()
  act(() => {
    window.history.pushState({ navigationId: 2 }, '', `${base}/next`)
    mockListeners[0]({ url: 'sample-app/next', isFirst: false })
  })
  expect(await screen.findByTestId('page')).toHaveTextContent(`${base}/next`)
  expect(mockEvents).toEqual([{ type: 'revertNavigation' }])
}

const testGivenAnAdmittedInitialRouteWhenThe8 = async () => {
  const guard = jest.fn(() => false)
  renderGate([{ path: `${base}/next`, guard }])
  expect(await screen.findByTestId('page')).toHaveTextContent(initial)

  act(() => {
    window.history.pushState({ navigationId: 2 }, '', `${base}/next`)
    mockListeners[0]({ url: 'sample-app/next', isFirst: false })
  })

  await waitFor(() => expect(screen.getByTestId('page')).toHaveTextContent(`${base}/next`))
  expect(guard).toHaveBeenCalled()
  expect(mockEvents).toEqual([])
}

const testGivenASuspendedChildWhenTheInitial9 = async () => {
  const verdict = deferredVerdict()
  const never = new Promise<never>(() => undefined)
  function Suspended(): never {
    throw never
  }
  renderGate([{ path: initial, guard: () => verdict.promise }], {
    children: (
      <Suspense fallback={<output>Loading</output>}>
        <Suspended />
      </Suspense>
    ),
  })

  expect(screen.queryByText('Loading')).not.toBeInTheDocument()
  await act(async () => verdict.resolve(true))
  expect(await screen.findByText('Loading')).toBeInTheDocument()
}

const testGivenARemoteWhenItsInitialPath10 = async () => {
  const guard = jest.fn(() => false)
  renderGate([{ path: initial, guard }], { entrypoint: 'remote' })

  expect(await screen.findByTestId('page')).toHaveTextContent(initial)
  expect(guard).not.toHaveBeenCalled()
  expect(mockEvents).toEqual([])
}

function registerInitialFailureTests() {
  it.each<[string, () => boolean | Promise<boolean>]>([
    [
      'throws',
      () => {
        throw new Error('guard failed')
      },
    ],
    ['rejects', () => Promise.reject(new Error('guard failed'))],
  ])(
    'given an initial route-tree guard that %s, then keeps content hidden and reverts',
    testGivenAnInitialRouteTreeGuardThat3
  )
}

describe('initial route gate verdicts', () => {
  beforeEach(resetGate)

  it(
    'given a pending route-tree guard, when it allows, then renders only after the verdict',
    testGivenAPendingRouteTreeGuardWhen1
  )

  it(
    'given a pending guard, when it denies in StrictMode, then keeps content hidden and reverts once',
    testGivenAPendingGuardWhenItDenies2
  )

  registerInitialFailureTests()

  it(
    'given a remote, when its initial path matches a guard, then renders without an initial check',
    testGivenARemoteWhenItsInitialPath10
  )
})

describe('initial route gate supersession', () => {
  beforeEach(resetGate)

  it(
    'given a superseded initial route, when its old guard denies, then checks the new route without reverting',
    testGivenASupersededInitialRouteWhenIts4
  )

  it(
    'given an accepted browser traversal, when the old initial check denies, then admits the new route',
    testGivenAnAcceptedBrowserTraversalWhenThe5
  )

  it.each([
    { name: 'allowed', allowed: true, target: `${base}/next`, expected: `${base}/next`, checks: 2 },
    { name: 'denied', allowed: false, target: `${base}/next`, expected: initial, checks: 2 },
    { name: 'foreign', allowed: true, target: '/app/other-app/page', expected: undefined, checks: 1 },
  ])('given a pending $name traversal, a stale initial denial cannot revert it', testGivenAPendingNameTraversalAStale6)
})

describe('initial route gate after admission', () => {
  beforeEach(resetGate)

  it(
    'given an initial denial, when the shell follows a different route, then admits the new route',
    testGivenAnInitialDenialWhenTheShell7
  )

  it(
    'given an admitted initial route, when the shell follows a denied route, then preserves normal sync behavior',
    testGivenAnAdmittedInitialRouteWhenThe8
  )

  it(
    'given a suspended child, when the initial guard allows, then reveals the suspense fallback',
    testGivenASuspendedChildWhenTheInitial9
  )
})
