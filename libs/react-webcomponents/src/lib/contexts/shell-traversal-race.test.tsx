import { act, fireEvent, screen, waitFor } from '@testing-library/react'
import {
  base,
  mockListeners,
  mockPublished,
  mount,
  resetScopingFixture,
} from '../../../test-support/synced-location-scoping.fixture'
import { deferredVerdict } from '../../../test-support/browser-traversal.fixture'
import { ShellTraversalPage as Page } from '../../../test-support/shell-traversal.fixture'
import type { SyncedNavigationGuard, SyncedShellGuard } from './syncedNavigation'

function setupShellTraversalRace() {
  beforeEach(resetScopingFixture)
  afterEach(() => {
    jest.restoreAllMocks()
    jest.useRealTimers()
  })
}

function defineShellTraversalScenario(name: string, test: () => Promise<void>) {
  describe('Shell moves during a browser traversal', () => {
    setupShellTraversalRace()
    it(name, test)
  })
}

defineShellTraversalScenario(
  'given a Shell move before its notification, checks it instead of rendering an unchecked target',
  async () => {
    const traversal = deferredVerdict()
    const shellDecision = deferredVerdict()
    const guard = jest.fn(() => traversal.promise)
    const shell = jest.fn(() => shellDecision.promise)
    mount('remote', <Page traversal={guard} shell={shell} />)

    act(() => {
      window.history.replaceState({}, '', `${base}/list`)
      window.dispatchEvent(new PopStateEvent('popstate'))
      window.history.pushState({}, '', `${base}/private`)
    })
    await act(async () => traversal.resolve(true))
    await waitFor(() => expect(shell).toHaveBeenCalled())
    expect(screen.getByTestId('page')).toHaveTextContent(base)

    act(() => {
      mockListeners.forEach((listener) => listener({ url: 'sample-app/private', isFirst: false }))
      jest.advanceTimersByTime(0)
    })
    expect(screen.getByTestId('page')).toHaveTextContent(base)
    await act(async () => shellDecision.resolve(true))
    await waitFor(() => expect(screen.getByTestId('page')).toHaveTextContent(`${base}/private`))
    expect(mockPublished).toEqual([])
  }
)

defineShellTraversalScenario(
  'given a Shell redirect after a changed traversal, never renders the unguarded target',
  async () => {
    const traversal = deferredVerdict()
    const shell: SyncedShellGuard = async ({ to }) =>
      to.pathname === `${base}/private` ? { redirectTo: `${base}/login` } : true
    mount('remote', <Page traversal={() => traversal.promise} shell={shell} />)
    act(() => {
      window.history.replaceState({}, '', `${base}/list`)
      window.dispatchEvent(new PopStateEvent('popstate'))
      window.history.pushState({}, '', `${base}/private`)
    })
    await act(async () => traversal.resolve(true))

    await waitFor(() => expect(screen.getByTestId('page')).toHaveTextContent(`${base}/login`))
    expect(window.location.pathname).toBe(`${base}/login`)
    expect(mockPublished).toEqual([])
  }
)

defineShellTraversalScenario(
  'given a Shell return to the displayed URL, cancels an older pending own navigation',
  async () => {
    const traversal = deferredVerdict()
    const own = deferredVerdict()
    const guard: SyncedNavigationGuard = ({ action }) => (action === 'pop' ? traversal.promise : own.promise)
    mount('remote', <Page traversal={guard} shell={async () => true} />)

    act(() => {
      window.history.replaceState({}, '', `${base}/list`)
      window.dispatchEvent(new PopStateEvent('popstate'))
      fireEvent.click(screen.getByText('Navigate'))
      window.history.pushState({}, '', base)
    })
    await act(async () => traversal.resolve(true))
    await act(async () => own.resolve(true))

    expect(screen.getByTestId('page')).toHaveTextContent(base)
    expect(window.location.pathname).toBe(base)
    expect(mockPublished).toEqual([])
  }
)

defineShellTraversalScenario(
  'given another router sees a Shell return, prevents an older own navigation from overwriting it',
  async () => {
    const traversal = deferredVerdict()
    const own = deferredVerdict()
    const guard: SyncedNavigationGuard = ({ action }) => (action === 'pop' ? traversal.promise : own.promise)
    mount('remote', <Page traversal={guard} shell={async () => true} />)

    act(() => {
      window.history.replaceState({}, '', `${base}/list`)
      window.dispatchEvent(new PopStateEvent('popstate'))
      fireEvent.click(screen.getByText('Navigate'))
    })
    mount('remote')
    act(() => {
      window.history.pushState({}, '', base)
      mockListeners.forEach((listener) => listener({ url: 'sample-app', isFirst: false }))
      jest.advanceTimersByTime(0)
    })
    await act(async () => own.resolve(true))
    await act(async () => traversal.resolve(true))

    expect(screen.getByTestId('page')).toHaveTextContent(base)
    expect(window.location.pathname).toBe(base)
    expect(mockPublished).toEqual([])
  }
)

defineShellTraversalScenario(
  'given a rollback announcement, preserves a newer own navigation in a router mounted during traversal',
  async () => {
    const traversal = deferredVerdict()
    const own = deferredVerdict()
    mount(
      'remote',
      <Page traversal={({ action }) => (action === 'pop' ? traversal.promise : true)} shell={async () => true} />
    )
    act(() => {
      window.history.replaceState({}, '', `${base}/list`)
      window.dispatchEvent(new PopStateEvent('popstate'))
    })
    mount('remote', <Page id="other" traversal={() => own.promise} shell={async () => true} />)
    fireEvent.click(screen.getByText('Navigate other'))
    await act(async () => traversal.resolve(false))

    act(() => {
      mockListeners.forEach((listener) => listener({ url: 'sample-app', isFirst: false }))
      jest.advanceTimersByTime(0)
    })
    await act(async () => own.resolve(true))
    await waitFor(() => expect(screen.getByTestId('other')).toHaveTextContent(`${base}/new`))
    expect(window.location.pathname).toBe(`${base}/new`)
  }
)

defineShellTraversalScenario(
  'given a synchronous rollback announcement, preserves the newer own navigation',
  async () => {
    const traversal = deferredVerdict()
    const own = deferredVerdict()
    mount(
      'remote',
      <Page traversal={({ action }) => (action === 'pop' ? traversal.promise : true)} shell={async () => true} />
    )
    act(() => {
      window.history.replaceState({}, '', `${base}/list`)
      window.dispatchEvent(new PopStateEvent('popstate'))
    })
    mount('remote', <Page id="other" traversal={() => own.promise} shell={async () => true} />)
    fireEvent.click(screen.getByText('Navigate other'))
    const replaceState = window.history.replaceState.bind(window.history)
    jest.spyOn(window.history, 'replaceState').mockImplementationOnce((state, unused, url) => {
      replaceState(state, unused, url)
      mockListeners.forEach((listener) => listener({ url: 'sample-app', isFirst: false }))
    })
    await act(async () => traversal.resolve(false))
    act(() => jest.advanceTimersByTime(0))
    await act(async () => own.resolve(true))

    await waitFor(() => expect(screen.getByTestId('other')).toHaveTextContent(`${base}/new`))
    expect(window.location.pathname).toBe(`${base}/new`)
  }
)

defineShellTraversalScenario(
  'given newer Shell writes return to the traversed URL, does not restore an older denial',
  async () => {
    const traversal = deferredVerdict()
    mount('remote', <Page traversal={() => traversal.promise} shell={async () => true} />)
    act(() => {
      window.history.replaceState({ entry: 'old' }, '', `${base}/list`)
      window.dispatchEvent(new PopStateEvent('popstate'))
      window.history.pushState({ entry: 'intermediate' }, '', `${base}/private`)
      window.history.pushState({ entry: 'new' }, '', `${base}/list`)
    })
    await act(async () => traversal.resolve(false))

    await waitFor(() => expect(screen.getByTestId('page')).toHaveTextContent(`${base}/list`))
    expect(window.location.pathname).toBe(`${base}/list`)
    expect(window.history.state).toEqual({ entry: 'new' })
  }
)

defineShellTraversalScenario(
  'given newer Shell writes return to the traversed URL, does not commit an older own request',
  async () => {
    const traversal = deferredVerdict()
    const own = deferredVerdict()
    const guard: SyncedNavigationGuard = ({ action }) => (action === 'pop' ? traversal.promise : own.promise)
    mount('remote', <Page traversal={guard} shell={async () => true} />)
    act(() => {
      window.history.replaceState({ entry: 'old' }, '', `${base}/list`)
      window.dispatchEvent(new PopStateEvent('popstate'))
      fireEvent.click(screen.getByText('Navigate'))
      window.history.pushState({ entry: 'intermediate' }, '', `${base}/private`)
      window.history.pushState({ entry: 'new' }, '', `${base}/list`)
    })
    await act(async () => own.resolve(true))
    expect(window.location.pathname).toBe(`${base}/list`)
    expect(window.history.state).toEqual({ entry: 'new' })
    await act(async () => traversal.resolve(false))

    await waitFor(() => expect(screen.getByTestId('page')).toHaveTextContent(`${base}/list`))
    expect(window.history.state).toEqual({ entry: 'new' })
  }
)

defineShellTraversalScenario('given an own request after the Shell return, preserves that newer request', async () => {
  const traversal = deferredVerdict()
  const own = deferredVerdict()
  const guard: SyncedNavigationGuard = ({ action }) => (action === 'pop' ? traversal.promise : own.promise)
  mount('remote', <Page traversal={guard} shell={async () => true} />)

  act(() => {
    window.history.replaceState({}, '', `${base}/list`)
    window.dispatchEvent(new PopStateEvent('popstate'))
    window.history.pushState({}, '', base)
    fireEvent.click(screen.getByText('Navigate'))
  })
  await act(async () => traversal.resolve(true))
  act(() => {
    mockListeners.forEach((listener) => listener({ url: 'sample-app', isFirst: false }))
    jest.advanceTimersByTime(0)
  })
  await act(async () => own.resolve(true))

  await waitFor(() => expect(screen.getByTestId('page')).toHaveTextContent(`${base}/new`))
  expect(window.location.pathname).toBe(`${base}/new`)
})

defineShellTraversalScenario(
  'given a newer own request is denied, resumes checking the earlier Shell target',
  async () => {
    const traversal = deferredVerdict()
    const own = deferredVerdict()
    const guard: SyncedNavigationGuard = ({ action }) => (action === 'pop' ? traversal.promise : own.promise)
    const shell = jest.fn(async () => true)
    mount('remote', <Page traversal={guard} shell={shell} />)

    act(() => {
      window.history.replaceState({}, '', `${base}/list`)
      window.dispatchEvent(new PopStateEvent('popstate'))
      window.history.pushState({}, '', `${base}/private`)
      fireEvent.click(screen.getByText('Navigate'))
    })
    await act(async () => traversal.resolve(true))
    expect(screen.getByTestId('page')).toHaveTextContent(base)
    await act(async () => own.resolve(false))

    await waitFor(() => expect(screen.getByTestId('page')).toHaveTextContent(`${base}/private`))
    expect(shell).toHaveBeenCalled()
    expect(window.location.pathname).toBe(`${base}/private`)
  }
)

defineShellTraversalScenario(
  'given a Shell notification for an own navigation started during a pending traversal, keeps that navigation',
  async () => {
    const traversal = deferredVerdict()
    const own = deferredVerdict()
    const guard: SyncedNavigationGuard = ({ action }) => (action === 'pop' ? traversal.promise : own.promise)
    mount('remote', <Page traversal={guard} shell={async () => true} />)

    act(() => {
      window.history.replaceState({}, '', `${base}/list`)
      window.dispatchEvent(new PopStateEvent('popstate'))
      window.history.pushState({}, '', `${base}/private`)
      fireEvent.click(screen.getByText('Navigate'))
    })
    act(() => {
      mockListeners.forEach((listener) => listener({ url: 'sample-app/private', isFirst: false }))
      jest.advanceTimersByTime(0)
    })
    await act(async () => traversal.resolve(true))
    await act(async () => own.resolve(true))

    await waitFor(() => expect(screen.getByTestId('page')).toHaveTextContent(`${base}/new`))
    expect(window.location.pathname).toBe(`${base}/new`)
  }
)
