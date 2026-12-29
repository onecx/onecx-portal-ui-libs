import { act, fireEvent, screen, waitFor } from '@testing-library/react'
import {
  base,
  initial,
  initialRedirect,
  login,
  mockEvents,
  renderApp,
  rescue,
  resetApp,
  testInitialSelfRedirect,
} from '../../../../test-support/redirect-test-support'

const testGivenAnAsynchronousInitialRedirectThenRenders1 = async () => {
  renderApp([{ path: initial, guard: () => Promise.resolve({ redirectTo: `${login}?next=private#form` }) }])

  expect(screen.queryByTestId('page')).not.toBeInTheDocument()
  expect(await screen.findByTestId('page')).toHaveTextContent(login)
  expect(window.location.search).toBe('?next=private')
  expect(window.location.hash).toBe('#form')
  expect(mockEvents).toEqual([])
}

const testGivenAnActivationDenialAndAsynchronousRedirect3 = async () => {
  renderApp([
    { path: login, guard: () => false },
    { path: login, guard: () => Promise.resolve({ redirectTo: `${rescue}?next=1#form` }) },
  ])
  await screen.findByTestId('page')

  fireEvent.click(screen.getByText('Navigate to login'))
  await waitFor(() => expect(screen.getByTestId('page')).toHaveTextContent(rescue))
  expect(window.location.search).toBe('?next=1')
  expect(window.location.hash).toBe('#form')
}

const testGivenAnInitialActivationDenialAndRedirect4 = async () => {
  renderApp([{ path: initial, guard: () => false }, initialRedirect])

  expect(await screen.findByTestId('page')).toHaveTextContent(login)
  expect(mockEvents).toEqual([])
}

const testGivenARouteTreeActivationRedirectThen5 = async () => {
  renderApp([
    { routes: [{ path: 'login', handle: { onecx: { canActivate: () => ({ redirectTo: rescue }) } } }], basename: base },
  ])
  await screen.findByTestId('page')

  fireEvent.click(screen.getByText('Navigate to login'))

  await waitFor(() => expect(screen.getByTestId('page')).toHaveTextContent(rescue))
  expect(window.location.pathname).toBe(rescue)
}

const testGivenARouteTreeInitialRedirectThen6 = async () => {
  renderApp([
    {
      routes: [{ path: 'private', handle: { onecx: { canActivate: () => ({ redirectTo: login }) } } }],
      basename: base,
    },
  ])

  expect(await screen.findByTestId('page')).toHaveTextContent(login)
  expect(mockEvents).toEqual([])
}

const testGivenADeactivationDenialAndActivationRedirect7 = async () => {
  const deactivate = jest.fn(() => Promise.resolve(false))
  renderApp([{ path: login, guard: () => ({ redirectTo: rescue }) }], { deactivate })
  await screen.findByTestId('page')

  fireEvent.click(screen.getByText('Navigate to login'))
  await waitFor(() => expect(deactivate).toHaveBeenCalled())
  await act(async () => undefined)
  expect(screen.getByTestId('page')).toHaveTextContent(initial)
  expect(window.location.pathname).toBe(initial)
}

const testGivenAnAsynchronousDeactivationRedirectThenNavigates8 = async () => {
  renderApp([], {
    deactivate: ({ nextLocation }) => Promise.resolve(nextLocation.pathname === login ? { redirectTo: rescue } : true),
  })
  await screen.findByTestId('page')

  fireEvent.click(screen.getByText('Navigate to login'))
  await waitFor(() => expect(screen.getByTestId('page')).toHaveTextContent(rescue))
}

const testGivenAnInvalidRedirectThenCancelsThe12 = async (redirectTo: string) => {
  const guard = jest.fn(() => ({ redirectTo }))
  renderApp([{ path: login, guard }])
  await screen.findByTestId('page')

  fireEvent.click(screen.getByText('Navigate to login'))
  await waitFor(() => expect(guard).toHaveBeenCalled())
  await act(async () => undefined)
  expect(window.location.pathname).toBe(initial)
}

const testGivenARemoteThenAllowsARedirect13 = async () => {
  const guard = jest.fn(() => ({ redirectTo: rescue }))
  renderApp([{ path: login, guard }], { entrypoint: 'remote' })
  await screen.findByTestId('page')

  fireEvent.click(screen.getByText('Navigate to login'))
  await waitFor(() => expect(screen.getByTestId('page')).toHaveTextContent(rescue))
  expect(window.location.pathname).toBe(rescue)
}

function registerInvalidRedirectTests() {
  it.each(['https://example.com/app/login', '//example.com/app/login', '/other/login', '/app/../other'])(
    'given an invalid redirect %s, then cancels the navigation',
    testGivenAnInvalidRedirectThenCancelsThe12
  )
}

describe('initial guard redirects through the router', () => {
  beforeEach(resetApp)
  afterEach(() => jest.useRealTimers())

  it(
    'given an asynchronous initial redirect, then renders only its admitted destination',
    testGivenAnAsynchronousInitialRedirectThenRenders1
  )

  it('given an initial redirect to itself, then keeps content hidden and requests a revert', testInitialSelfRedirect)

  it(
    'given an initial activation denial and redirect, then admits the redirected route',
    testGivenAnInitialActivationDenialAndRedirect4
  )

  it('given a route-tree initial redirect, then admits only its destination', testGivenARouteTreeInitialRedirectThen6)
})

describe('own navigation guard redirects through the router', () => {
  beforeEach(resetApp)
  afterEach(() => jest.useRealTimers())

  it(
    'given an activation denial and asynchronous redirect, then redirects the own navigation',
    testGivenAnActivationDenialAndAsynchronousRedirect3
  )

  it(
    'given a route-tree activation redirect, then guards and navigates to its destination',
    testGivenARouteTreeActivationRedirectThen5
  )

  it(
    'given a deactivation denial and activation redirect, then remains on the current route',
    testGivenADeactivationDenialAndActivationRedirect7
  )

  it(
    'given an asynchronous deactivation redirect, then navigates to its guarded destination',
    testGivenAnAsynchronousDeactivationRedirectThenNavigates8
  )

  registerInvalidRedirectTests()

  it('given a remote, then allows a redirect inside the deployment path', testGivenARemoteThenAllowsARedirect13)
})
