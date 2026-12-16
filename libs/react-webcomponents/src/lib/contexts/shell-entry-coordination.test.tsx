import { act, fireEvent, screen, waitFor } from '@testing-library/react'
import { deferredVerdict } from '../../../test-support/browser-traversal.fixture'
import { ShellTraversalPage } from '../../../test-support/shell-traversal.fixture'
import { base, mockListeners, mount, resetScopingFixture } from '../../../test-support/synced-location-scoping.fixture'
import type { SyncedNavigationGuard, SyncedShellGuard } from './syncedNavigation'

const notify = () => mockListeners.forEach((listener) => listener({ url: 'sample-app/private', isFirst: false }))

function followPrivate(state: object) {
  act(() => {
    window.history.pushState(state, '', `${base}/private`)
    notify()
    jest.advanceTimersByTime(0)
  })
}

function setupShellEntryCoordination() {
  beforeEach(resetScopingFixture)
  afterEach(() => {
    jest.restoreAllMocks()
    jest.useRealTimers()
  })
}

function defineShellEntryScenario(name: string, test: () => Promise<void>) {
  describe('Shell history entry coordination', () => {
    setupShellEntryCoordination()
    it(name, test)
  })
}

function rollbackToHome(spy: jest.SpyInstance) {
  const replaceState = window.history.replaceState.bind(window.history)
  spy.mockImplementationOnce((_state, unused, url) => replaceState({ entry: 'home' }, unused, url))
}

function announceListEntry(replaceState: History['replaceState'], entry: string) {
  replaceState({ entry }, '', `${base}/list`)
  window.dispatchEvent(new PopStateEvent('popstate'))
}

function mountHomeShellTraversalPage(traversal: SyncedNavigationGuard, shell: SyncedShellGuard) {
  window.history.replaceState({ entry: 'home' }, '', base)
  mount('remote', <ShellTraversalPage traversal={traversal} shell={shell} />)
}

defineShellEntryScenario(
  'given a rollback echo and a denied newer own navigation, follows the restored location',
  async () => {
    const traversal = deferredVerdict()
    const own = deferredVerdict()
    mount(
      'remote',
      <ShellTraversalPage
        traversal={({ action }) => (action === 'pop' ? traversal.promise : true)}
        shell={async () => true}
      />
    )
    act(() => {
      window.history.replaceState({}, '', `${base}/list`)
      window.dispatchEvent(new PopStateEvent('popstate'))
    })
    mount('remote', <ShellTraversalPage id="other" traversal={() => own.promise} shell={async () => true} />)
    fireEvent.click(screen.getByText('Navigate other'))
    await act(async () => traversal.resolve(false))
    act(() => {
      notify()
      jest.advanceTimersByTime(0)
    })
    await act(async () => own.resolve(false))

    await waitFor(() => expect(screen.getByTestId('other')).toHaveTextContent(base))
    expect(window.location.pathname).toBe(base)
  }
)

defineShellEntryScenario(
  'given a newer same-URL Shell entry, follows it while the old traversal guard remains pending',
  async () => {
    const traversal = deferredVerdict()
    const shell = jest.fn(async () => true)
    mount('remote', <ShellTraversalPage traversal={() => traversal.promise} shell={shell} />)
    act(() => {
      window.history.replaceState({ entry: 'old' }, '', `${base}/list`)
      window.dispatchEvent(new PopStateEvent('popstate'))
      window.history.pushState({ entry: 'new' }, '', `${base}/list`)
      notify()
      jest.advanceTimersByTime(0)
    })

    await waitFor(() => expect(screen.getByTestId('page')).toHaveTextContent(`${base}/list`))
    expect(shell).toHaveBeenCalled()
    expect(window.history.state).toEqual({ entry: 'new' })
  }
)

defineShellEntryScenario(
  'given a newer same-URL entry before a scheduled Shell check, follows it without waiting for traversal',
  async () => {
    const traversal = deferredVerdict()
    const shell = jest.fn(async () => true)
    mount('remote', <ShellTraversalPage traversal={() => traversal.promise} shell={shell} />)
    act(() => {
      window.history.replaceState({ entry: 'old' }, '', `${base}/list`)
      window.dispatchEvent(new PopStateEvent('popstate'))
      notify()
      window.history.pushState({ entry: 'new' }, '', `${base}/list`)
      jest.advanceTimersByTime(0)
    })

    await waitFor(() => expect(screen.getByTestId('page')).toHaveTextContent(`${base}/list`))
    expect(shell).toHaveBeenCalled()
    expect(window.history.state).toEqual({ entry: 'new' })
  }
)

defineShellEntryScenario(
  'given cloned rollback state and a denied own navigation, does not recheck the already displayed route',
  async () => {
    const traversal = deferredVerdict()
    const own = deferredVerdict()
    const shell = jest.fn(async () => ({ redirectTo: `${base}/login` }))
    window.history.replaceState({ entry: 'home' }, '', base)
    mount(
      'remote',
      <ShellTraversalPage
        traversal={({ action }) => (action === 'pop' ? traversal.promise : own.promise)}
        shell={shell}
      />
    )
    act(() => {
      window.history.replaceState({ entry: 'list' }, '', `${base}/list`)
      window.dispatchEvent(new PopStateEvent('popstate'))
      fireEvent.click(screen.getByText('Navigate'))
    })
    const spy = jest.spyOn(window.history, 'replaceState')
    rollbackToHome(spy)
    await act(async () => traversal.resolve(false))
    await act(async () => own.resolve(false))

    expect(screen.getByTestId('page')).toHaveTextContent(base)
    expect(window.location.pathname).toBe(base)
    expect(shell).not.toHaveBeenCalled()
  }
)

defineShellEntryScenario(
  'given consecutive cloned rollbacks and a denied own navigation, keeps the displayed route without Shell rechecking',
  async () => {
    const first = deferredVerdict()
    const second = deferredVerdict()
    const own = deferredVerdict()
    const traversal = jest.fn().mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise)
    const shell = jest.fn(async () => ({ redirectTo: `${base}/login` }))
    const guard: SyncedNavigationGuard = ({ action }) => (action === 'pop' ? traversal() : own.promise)
    mountHomeShellTraversalPage(guard, shell)
    const replaceState = window.history.replaceState.bind(window.history)
    const spy = jest.spyOn(window.history, 'replaceState')
    act(() => announceListEntry(replaceState, 'first'))
    rollbackToHome(spy)
    await act(async () => first.resolve(false))
    act(() => {
      announceListEntry(replaceState, 'second')
      fireEvent.click(screen.getByText('Navigate'))
    })
    rollbackToHome(spy)
    await act(async () => second.resolve(false))
    await act(async () => own.resolve(false))

    expect(screen.getByTestId('page')).toHaveTextContent(base)
    expect(window.location.pathname).toBe(base)
    expect(shell).not.toHaveBeenCalled()
  }
)

defineShellEntryScenario(
  'given a second Shell entry with the same URL, checks it instead of applying an older redirect',
  async () => {
    let finish!: (result: { redirectTo: string }) => void
    const shell = jest
      .fn()
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            finish = resolve
          })
      )
      .mockResolvedValue(true)
    mount('remote', <ShellTraversalPage traversal={() => true} shell={shell} />)
    followPrivate({ entry: 'first' })
    await waitFor(() => expect(shell).toHaveBeenCalledTimes(1))

    followPrivate({ entry: 'second' })
    await waitFor(() => expect(shell).toHaveBeenCalledTimes(2))
    await act(async () => finish({ redirectTo: `${base}/login` }))

    await waitFor(() => expect(screen.getByTestId('page')).toHaveTextContent(`${base}/private`))
    expect(window.history.state).toEqual({ entry: 'second' })
  }
)

defineShellEntryScenario(
  'given a newer same-URL entry before its notification, ignores the older pending redirect',
  async () => {
    let finish!: (result: { redirectTo: string }) => void
    const shell = jest
      .fn()
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            finish = resolve
          })
      )
      .mockResolvedValue(true)
    mount('remote', <ShellTraversalPage traversal={() => true} shell={shell} />)
    followPrivate({ entry: 'first' })
    await waitFor(() => expect(shell).toHaveBeenCalledTimes(1))

    act(() => window.history.pushState({ entry: 'second' }, '', `${base}/private`))
    await act(async () => finish({ redirectTo: `${base}/login` }))
    expect(window.location.pathname).toBe(`${base}/private`)
    expect(window.history.state).toEqual({ entry: 'second' })
    act(() => {
      notify()
      jest.advanceTimersByTime(0)
    })
    await waitFor(() => expect(screen.getByTestId('page')).toHaveTextContent(`${base}/private`))
  }
)
