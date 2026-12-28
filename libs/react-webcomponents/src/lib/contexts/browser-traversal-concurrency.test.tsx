import { act, fireEvent, screen, waitFor } from '@testing-library/react'
import {
  base,
  follow,
  mfe,
  mockPublished,
  mount,
  resetScopingFixture,
} from '../../../test-support/synced-location-scoping.fixture'
import { deferredVerdict, NavigationProbe } from '../../../test-support/browser-traversal.fixture'
import type { SyncedNavigationGuard } from './syncedNavigation'

interface PendingTraversalScenario {
  own: boolean
  traversal: boolean
  before: string
  after: string
  publications: number
}

interface DeniedTraversalScenario {
  allowed: boolean
  expected: string
}

interface AllowedTraversalScenario {
  ownAllowed: boolean
  expected: string
  publications: number
}

interface ForeignTraversalScenario {
  ownAllowed: boolean
  browser: string
  displayed: string
  publications: number
}

function defineConcurrentScenario(register: () => void) {
  describe('concurrent browser and app navigation', () => {
    beforeEach(resetScopingFixture)
    afterEach(() => jest.useRealTimers())
    register()
  })
}

async function runPendingTraversalScenario({ own, traversal, before, after, publications }: PendingTraversalScenario) {
  const pending = deferredVerdict()
  const guard = jest.fn(({ action }: Parameters<SyncedNavigationGuard>[0]) =>
    action === 'pop' ? pending.promise : own
  )
  mount('remote', <NavigationProbe guard={guard} />)

  act(() => {
    window.history.replaceState(null, '', `${base}/list`)
    window.dispatchEvent(new PopStateEvent('popstate'))
  })
  fireEvent.click(screen.getByText('Navigate'))
  await waitFor(() => expect(guard).toHaveBeenCalledWith(expect.objectContaining({ action: 'push' })))
  await waitFor(() => expect(screen.getByTestId('page')).toHaveTextContent(before))
  await act(async () => pending.resolve(traversal))

  await waitFor(() => expect(window.location.pathname).toBe(after))
  expect(screen.getByTestId('page')).toHaveTextContent(after)
  expect(mockPublished).toHaveLength(publications)
}

async function runDeniedTraversalScenario({ allowed, expected }: DeniedTraversalScenario) {
  const own = deferredVerdict()
  const guard: SyncedNavigationGuard = ({ action }) => (action === 'pop' ? false : own.promise)
  mount('remote', <NavigationProbe guard={guard} />)

  act(() => {
    window.history.replaceState(null, '', `${base}/list`)
    window.dispatchEvent(new PopStateEvent('popstate'))
    fireEvent.click(screen.getByText('Navigate'))
  })
  await waitFor(() => expect(window.location.pathname).toBe(base))
  expect(screen.getByTestId('page')).toHaveTextContent(base)
  expect(mockPublished).toEqual([])
  await act(async () => own.resolve(allowed))

  await waitFor(() => expect(screen.getByTestId('page')).toHaveTextContent(expected))
  expect(window.location.pathname).toBe(expected)
}

async function runAllowedTraversalScenario({ ownAllowed, expected, publications }: AllowedTraversalScenario) {
  const traversal = deferredVerdict()
  const own = deferredVerdict()
  const guard: SyncedNavigationGuard = ({ action }) => (action === 'pop' ? traversal.promise : own.promise)
  mount('remote', <NavigationProbe guard={guard} />)

  act(() => {
    window.history.replaceState(null, '', `${base}/list`)
    window.dispatchEvent(new PopStateEvent('popstate'))
  })
  fireEvent.click(screen.getByText('Navigate'))
  await act(async () => traversal.resolve(true))
  expect(screen.getByTestId('page')).toHaveTextContent(base)
  expect(mockPublished).toHaveLength(0)
  await act(async () => own.resolve(ownAllowed))

  await waitFor(() => expect(screen.getByTestId('page')).toHaveTextContent(expected))
  expect(window.location.pathname).toBe(expected)
  expect(mockPublished).toHaveLength(publications)
}

async function runForeignTraversalScenario({ ownAllowed, browser, displayed, publications }: ForeignTraversalScenario) {
  const own = deferredVerdict()
  const guard: SyncedNavigationGuard = ({ action }) => (action === 'pop' ? true : own.promise)
  const currentMfe$ = mount('app', <NavigationProbe guard={guard} />)
  act(() => currentMfe$.next(mfe))

  act(() => {
    window.history.replaceState(null, '', '/app/other-app/page')
    window.dispatchEvent(new PopStateEvent('popstate'))
    fireEvent.click(screen.getByText('Navigate'))
  })
  await act(async () => {
    await Promise.resolve()
  })
  expect(mockPublished).toHaveLength(0)
  await act(async () => own.resolve(ownAllowed))

  await waitFor(() => expect(screen.getByTestId('page')).toHaveTextContent(displayed))
  expect(window.location.pathname).toBe(browser)
  expect(mockPublished).toHaveLength(publications)
}

defineConcurrentScenario(() =>
  it.each([
    { own: false, traversal: false, before: base, after: base, publications: 0 },
    { own: false, traversal: true, before: base, after: `${base}/list`, publications: 1 },
    { own: true, traversal: false, before: `${base}/new`, after: `${base}/new`, publications: 0 },
  ])(
    'given a pending traversal, preserves the $own own and $traversal traversal decisions',
    runPendingTraversalScenario
  )
)

defineConcurrentScenario(() =>
  it.each([
    { allowed: true, expected: `${base}/new` },
    { allowed: false, expected: base },
  ])(
    'given an older traversal denies, restores it while a newer app guard is pending: $allowed',
    runDeniedTraversalScenario
  )
)

describe('concurrent browser and app navigation', () => {
  beforeEach(resetScopingFixture)
  afterEach(() => jest.useRealTimers())
  it('given restoration fails, does not expose the denied route while a newer guard is pending', async () => {
    const own = deferredVerdict()
    const guard: SyncedNavigationGuard = ({ action }) => (action === 'pop' ? false : own.promise)
    mount('remote', <NavigationProbe guard={guard} />)

    act(() => {
      window.history.replaceState(null, '', `${base}/list`)
      window.dispatchEvent(new PopStateEvent('popstate'))
      fireEvent.click(screen.getByText('Navigate'))
    })
    const restore = jest.spyOn(window.history, 'replaceState').mockImplementationOnce(() => {
      throw new Error('history unavailable')
    })
    await waitFor(() => expect(restore).toHaveBeenCalled())
    expect(screen.getByTestId('page')).toHaveTextContent(base)
    expect(mockPublished).toEqual([])
    await act(async () => own.resolve(true))

    expect(await screen.findByTestId('page')).toHaveTextContent(`${base}/new`)
    expect(window.location.pathname).toBe(`${base}/new`)
    restore.mockRestore()
  })
})

defineConcurrentScenario(() =>
  it.each([
    { ownAllowed: true, expected: `${base}/new`, publications: 0 },
    { ownAllowed: false, expected: `${base}/list`, publications: 1 },
  ])(
    'given an earlier traversal allows, the newer pending navigation decides first: $ownAllowed',
    runAllowedTraversalScenario
  )
)

defineConcurrentScenario(() =>
  it.each([
    { ownAllowed: true, browser: `${base}/new`, displayed: `${base}/new`, publications: 0 },
    { ownAllowed: false, browser: '/app/other-app/page', displayed: base, publications: 1 },
  ])(
    'given a foreign traversal allows, the newer pending navigation decides first: $ownAllowed',
    runForeignTraversalScenario
  )
)

describe('concurrent browser and app navigation', () => {
  beforeEach(resetScopingFixture)
  afterEach(() => jest.useRealTimers())
  it('given a newer foreign shell location, stale traversal and own guard results cannot replace it', async () => {
    const traversal = deferredVerdict()
    const own = deferredVerdict()
    const guard: SyncedNavigationGuard = ({ action }) => (action === 'pop' ? traversal.promise : own.promise)
    const currentMfe$ = mount('app', <NavigationProbe guard={guard} />)
    act(() => currentMfe$.next(mfe))

    act(() => {
      window.history.replaceState(null, '', `${base}/list`)
      window.dispatchEvent(new PopStateEvent('popstate'))
    })
    fireEvent.click(screen.getByText('Navigate'))
    follow('/app/other-app/page')
    await act(async () => {
      traversal.resolve(true)
      own.resolve(true)
    })

    expect(screen.getByTestId('page')).toHaveTextContent(base)
    expect(window.location.pathname).toBe('/app/other-app/page')
    expect(mockPublished).toEqual([])
  })
})
