import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import {
  followShellCoordination as follow,
  home,
  login,
  notifyShellCoordination as notify,
  other,
  privateUrl,
  renderScopedApp,
  RouterPage,
  setupShellRequestCoordination,
} from '../../../test-support/shell-coordination.fixture'
import type { SyncedShellGuard } from './syncedNavigation'

function defineShellRequestScenario(name: string, test: () => Promise<void>) {
  describe('Shell request coordination', () => {
    setupShellRequestCoordination()
    it(name, test)
  })
}

defineShellRequestScenario(
  'given a denied newer own navigation, resumes and applies the pending Shell target',
  async () => {
    let finishShell: (result: boolean) => void = () => undefined
    const shell = jest
      .fn()
      .mockImplementationOnce(
        () =>
          new Promise<boolean>((resolve) => {
            finishShell = resolve
          })
      )
      .mockResolvedValue(true)
    const own = jest.fn(() => Promise.resolve(false))
    render(<RouterPage id="page" shell={shell} own={own} />)
    follow(privateUrl)
    await waitFor(() => expect(shell).toHaveBeenCalledTimes(1))
    fireEvent.click(screen.getByText('Other page'))
    await waitFor(() => expect(screen.getByTestId('page').textContent).toBe(privateUrl))
    await act(async () => finishShell(true))
    expect(window.location.pathname).toBe(privateUrl)
  }
)

defineShellRequestScenario(
  'given an own request after a Shell notification but before its check, preserves the newer request',
  async () => {
    let finishOwn: (allowed: boolean) => void = () => undefined
    const own = jest.fn(
      () =>
        new Promise<boolean>((resolve) => {
          finishOwn = resolve
        })
    )
    const shell = jest.fn(async () => true)
    render(<RouterPage id="page" shell={shell} own={own} />)

    act(() => {
      window.history.pushState({}, '', privateUrl)
      notify()
      fireEvent.click(screen.getByText('Other page'))
    })
    await waitFor(() => expect(own).toHaveBeenCalled())
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 10))
    })
    await act(async () => finishOwn(true))

    await waitFor(() => expect(screen.getByTestId('page')).toHaveTextContent(other))
    expect(window.location.pathname).toBe(other)
  }
)

defineShellRequestScenario(
  'given a denied own navigation superseding a Shell redirect, retries that redirect',
  async () => {
    let finishRedirect: (allowed: boolean) => void = () => undefined
    const shell: SyncedShellGuard = async ({ to }) => (to.pathname === privateUrl ? { redirectTo: login } : true)
    const own = jest
      .fn()
      .mockImplementationOnce(
        () =>
          new Promise<boolean>((resolve) => {
            finishRedirect = resolve
          })
      )
      .mockResolvedValueOnce(false)
      .mockResolvedValue(true)
    render(<RouterPage id="page" shell={shell} own={own} />)
    follow(privateUrl)
    await waitFor(() => expect(own).toHaveBeenCalledTimes(1))
    fireEvent.click(screen.getByText('Other page'))
    await waitFor(() => expect(screen.getByTestId('page').textContent).toBe(login))
    await act(async () => finishRedirect(true))
    expect(window.location.pathname).toBe(login)
  }
)

defineShellRequestScenario(
  'given a completed unguarded redirect, follows a later visit to the original target',
  async () => {
    const shell = jest.fn().mockResolvedValueOnce({ redirectTo: login }).mockResolvedValue(true)
    render(<RouterPage id="page" shell={shell} />)
    follow(privateUrl)
    await waitFor(() => expect(screen.getByTestId('page').textContent).toBe(login))
    follow(privateUrl)
    await waitFor(() => expect(screen.getByTestId('page').textContent).toBe(privateUrl))
  }
)

defineShellRequestScenario(
  'given an invalid redirect, a later Shell notification can retry the same target',
  async () => {
    const shell = jest.fn().mockResolvedValueOnce({ redirectTo: '/outside/login' }).mockResolvedValue(true)
    render(<RouterPage id="page" shell={shell} />)
    follow(privateUrl)
    await waitFor(() => expect(shell).toHaveBeenCalledTimes(1))
    expect(screen.getByTestId('page').textContent).toBe(home)
    act(notify)
    await waitFor(() => expect(screen.getByTestId('page').textContent).toBe(privateUrl))
  }
)

defineShellRequestScenario(
  'given a redirect back to the rejected Shell target, does not render or write it',
  async () => {
    const shell: SyncedShellGuard = async () => ({ redirectTo: login })
    const own = jest.fn(() => ({ redirectTo: privateUrl }))
    render(<RouterPage id="page" shell={shell} own={own} />)
    const replace = jest.spyOn(window.history, 'replaceState')
    follow(privateUrl)
    await waitFor(() => expect(own).toHaveBeenCalled())
    expect(screen.getByTestId('page').textContent).toBe(home)
    expect(replace).not.toHaveBeenCalled()
    replace.mockRestore()
  }
)

defineShellRequestScenario(
  'given a newer browser URL, a pending Shell redirect cannot overwrite it before the topic task',
  async () => {
    let finishRedirect: (allowed: boolean) => void = () => undefined
    const shell: SyncedShellGuard = async ({ to }) => (to.pathname === privateUrl ? { redirectTo: login } : true)
    const own = jest.fn(
      () =>
        new Promise<boolean>((resolve) => {
          finishRedirect = resolve
        })
    )
    render(<RouterPage id="page" shell={shell} own={own} />)
    const replace = jest.spyOn(window.history, 'replaceState')
    follow(privateUrl)
    await waitFor(() => expect(own).toHaveBeenCalled())
    await act(async () => {
      window.history.pushState({}, '', other)
      notify()
      finishRedirect(true)
      await Promise.resolve()
      await Promise.resolve()
    })
    expect(replace).not.toHaveBeenCalled()
    expect(window.location.pathname).toBe(other)
    await waitFor(() => expect(screen.getByTestId('page').textContent).toBe(other))
    replace.mockRestore()
  }
)

defineShellRequestScenario(
  'given a foreign Shell URL, settles a pending own request even if its guard never resolves',
  async () => {
    const own = jest.fn(() => new Promise<boolean>(() => undefined))
    renderScopedApp(own)
    await screen.findByText('Replace page')
    fireEvent.click(screen.getByText('Replace page'))
    await waitFor(() => expect(own).toHaveBeenCalled())
    follow('/app/foreign')
    await waitFor(() => expect(screen.getByTestId('outcome-page').textContent).toBe('denied'))
    expect(screen.getByTestId('page').textContent).toBe(home)
  }
)

defineShellRequestScenario(
  'given a changed browser URL before notification, settles a guarded request without writing',
  async () => {
    let finish: (allowed: boolean) => void = () => undefined
    const own = jest.fn(
      () =>
        new Promise<boolean>((resolve) => {
          finish = resolve
        })
    )
    renderScopedApp(own)
    await screen.findByText('Replace page')
    fireEvent.click(screen.getByText('Replace page'))
    await waitFor(() => expect(own).toHaveBeenCalled())
    await act(async () => {
      window.history.pushState({}, '', '/app/foreign')
      finish(true)
    })
    await waitFor(() => expect(screen.getByTestId('outcome-page').textContent).toBe('denied'))
    expect(window.location.pathname).toBe('/app/foreign')
  }
)

defineShellRequestScenario('given two routers redirecting to each other, stops the shared redirect chain', async () => {
  const first: SyncedShellGuard = async ({ to }) => (to.pathname === privateUrl ? { redirectTo: login } : true)
  const second: SyncedShellGuard = async ({ to }) => (to.pathname === login ? { redirectTo: privateUrl } : true)
  render(
    <>
      <RouterPage id="first" shell={first} />
      <RouterPage id="second" shell={second} />
    </>
  )
  const original = window.history.replaceState.bind(window.history)
  const replace = jest.spyOn(window.history, 'replaceState').mockImplementation((state, unused, url) => {
    original(state, unused, url)
    notify()
  })
  follow(privateUrl)
  await waitFor(() => expect(window.location.pathname).toBe(login))
  await act(() => new Promise((resolve) => setTimeout(resolve, 30)))
  expect(replace).toHaveBeenCalledTimes(1)
  expect(window.location.pathname).toBe(login)
  replace.mockRestore()
})
