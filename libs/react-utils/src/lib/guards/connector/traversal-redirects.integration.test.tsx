import { act, screen, waitFor } from '@testing-library/react'
import { base, deferred, initial, login, renderApp, resetApp } from '../../../../test-support/redirect-test-support'

const protectedPage = `${base}/protected`

async function traverseTo(path: string) {
  await screen.findByTestId('page')
  act(() => {
    window.history.replaceState({}, '', path)
    window.dispatchEvent(new PopStateEvent('popstate'))
  })
}

async function testActivationRedirectShowsTarget() {
  renderApp([{ path: protectedPage, guard: () => ({ redirectTo: `${login}?next=protected` }) }])

  await traverseTo(protectedPage)

  await waitFor(() => expect(screen.getByTestId('page')).toHaveTextContent(login))
  expect(window.location.pathname).toBe(login)
  expect(window.location.search).toBe('?next=protected')
}

async function testAsynchronousRedirectNeverRendersDestination() {
  const verdict = deferred()
  renderApp([{ path: protectedPage, guard: async () => (await verdict.promise) && { redirectTo: login } }])
  await traverseTo(protectedPage)
  await act(async () => undefined)
  expect(screen.getByTestId('page')).toHaveTextContent(initial)

  await act(async () => verdict.resolve(true))

  await waitFor(() => expect(screen.getByTestId('page')).toHaveTextContent(login))
  expect(window.location.pathname).toBe(login)
}

async function testDeactivationDenialKeepsCurrentPage() {
  const deactivate = jest.fn(() => false)
  renderApp([{ path: protectedPage, guard: () => ({ redirectTo: login }) }], { deactivate })

  await traverseTo(protectedPage)

  await waitFor(() => expect(window.location.pathname).toBe(initial))
  await act(async () => undefined)
  expect(screen.getByTestId('page')).toHaveTextContent(initial)
  expect(window.location.pathname).toBe(initial)
}

async function testRedirectCycleIsDenied() {
  const loginGuard = jest.fn(() => ({ redirectTo: protectedPage }))
  renderApp([
    { path: protectedPage, guard: () => ({ redirectTo: login }) },
    { path: login, guard: loginGuard },
  ])

  await traverseTo(protectedPage)

  await waitFor(() => expect(loginGuard).toHaveBeenCalled())
  await act(async () => undefined)
  expect(screen.getByTestId('page')).toHaveTextContent(initial)
  expect(window.location.pathname).toBe(initial)
}

describe('browser traversal to a redirecting destination', () => {
  beforeEach(resetApp)

  it(
    'given an activation redirect, when the user goes back to the destination, then the redirect target is shown',
    testActivationRedirectShowsTarget
  )

  it(
    'given an asynchronous activation redirect, when the user goes back, then the destination is never rendered',
    testAsynchronousRedirectNeverRendersDestination
  )

  it(
    'given a deactivation denial and an activation redirect, when the user goes back, then the current page stays',
    testDeactivationDenialKeepsCurrentPage
  )

  it(
    'given a redirect target that redirects back, when the user goes back, then the cycle is denied on the current page',
    testRedirectCycleIsDenied
  )
})
