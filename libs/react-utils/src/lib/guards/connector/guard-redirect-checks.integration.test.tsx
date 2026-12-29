import { act, fireEvent, screen, waitFor } from '@testing-library/react'
import {
  base,
  checkOtherApp,
  initial,
  login,
  mockListeners,
  renderApp,
  rescue,
  resetApp,
  testSupersededOwnRedirect,
} from '../../../../test-support/redirect-test-support'

const testGivenARedirectInACrossApp9 = async () => {
  renderApp([{ path: login, guard: () => ({ redirectTo: rescue }) }])
  await screen.findByTestId('page')

  await expect(checkOtherApp('/sample-app/login')).resolves.toBe(true)
  expect(window.location.pathname).toBe(initial)
}

const testGivenARedirectAndActivationDenialIn10 = async () => {
  renderApp([
    { path: login, guard: () => false },
    { path: login, guard: () => ({ redirectTo: rescue }) },
  ])
  await screen.findByTestId('page')

  await expect(checkOtherApp('/sample-app/login')).resolves.toBe(true)
  expect(window.location.pathname).toBe(initial)
}

const testGivenAShellFollowToARedirect11 = async () => {
  renderApp([{ path: rescue, guard: () => ({ redirectTo: login }) }])
  await screen.findByTestId('page')

  act(() => {
    window.history.pushState({}, '', rescue)
    mockListeners[0]({ url: 'sample-app/rescue', isFirst: false })
  })
  await waitFor(() => expect(screen.getByTestId('page')).toHaveTextContent(login))
  expect(window.location.pathname).toBe(login)
}

const testGivenAnActivationGuardAlongsideARedirect14 = async (_: string, fail: () => Promise<boolean>) => {
  const failed = jest.fn(fail)
  renderApp([
    { path: login, guard: failed },
    { path: login, guard: () => ({ redirectTo: rescue }) },
  ])
  await screen.findByTestId('page')

  await expect(checkOtherApp('/sample-app/login')).resolves.toBe(true)
  expect(window.location.pathname).toBe(initial)
  act(() => {
    window.history.pushState({}, '', login)
    mockListeners[0]({ url: 'sample-app/login', isFirst: false })
  })
  await waitFor(() => expect(screen.getByTestId('page')).toHaveTextContent(rescue))
  expect(window.location.pathname).toBe(rescue)
}

const testGivenARejectedActivationAndARedirect15 = async () => {
  renderApp([
    { path: login, guard: () => Promise.reject(new Error('guard failed')) },
    { path: login, guard: () => ({ redirectTo: rescue }) },
  ])
  await screen.findByTestId('page')
  fireEvent.click(screen.getByText('Navigate to login'))

  await waitFor(() => expect(screen.getByTestId('page')).toHaveTextContent(rescue))
  expect(window.location.pathname).toBe(rescue)
}

const testGivenADestinationThatDeniesThenCancels16 = async () => {
  const guard = jest.fn(() => false)
  renderApp([
    { path: login, guard: () => ({ redirectTo: rescue }) },
    { path: rescue, guard },
  ])
  await screen.findByTestId('page')

  fireEvent.click(screen.getByText('Navigate to login'))
  await waitFor(() => expect(guard).toHaveBeenCalled())
  await act(async () => undefined)
  expect(window.location.pathname).toBe(initial)
}

const testGivenCyclicRedirectsThenKeepsTheOriginal17 = async () => {
  const second = jest.fn(() => ({ redirectTo: login }))
  renderApp([
    { path: login, guard: () => ({ redirectTo: rescue }) },
    { path: rescue, guard: second },
  ])
  await screen.findByTestId('page')

  fireEvent.click(screen.getByText('Navigate to login'))
  await waitFor(() => expect(second).toHaveBeenCalled())
  await act(async () => undefined)
  expect(window.location.pathname).toBe(initial)
}

const testGivenAnEndlessChainOfDifferentRedirects18 = async () => {
  renderApp([
    {
      path: `${base}/*`,
      guard: ({ location }) => (location.pathname === initial ? true : { redirectTo: `${location.pathname}x` }),
    },
  ])
  await screen.findByTestId('page')

  fireEvent.click(screen.getByText('Track navigation'))
  await waitFor(() => expect(screen.getByTestId('navigation-outcome')).toHaveTextContent('denied'))
  expect(window.location.pathname).toBe(initial)
}

function registerFailedRedirectTests() {
  it.each<[string, () => Promise<boolean>]>([
    [
      'throws',
      () => {
        throw new Error('guard failed')
      },
    ],
    ['rejects', () => Promise.reject(new Error('guard failed'))],
  ])(
    'given an activation guard %s alongside a redirect, allows the check and redirects Shell sync',
    testGivenAnActivationGuardAlongsideARedirect14
  )
}

function registerSupersedingShellRedirectTests() {
  it.each([rescue, '/app/other-app/page'])(
    'given a newer Shell URL %s, then a pending own redirect cannot overwrite it',
    testSupersededOwnRedirect
  )
}

describe('cross-app and Shell guard redirects', () => {
  beforeEach(resetApp)
  afterEach(() => jest.useRealTimers())

  it(
    'given a redirect in a cross-app guard check, then answers true without navigating',
    testGivenARedirectInACrossApp9
  )

  it(
    'given a redirect and activation denial in a cross-app check, then allows without navigating',
    testGivenARedirectAndActivationDenialIn10
  )

  it(
    'given a Shell follow to a redirect-protected route, then redirects to its guarded destination',
    testGivenAShellFollowToARedirect11
  )

  registerFailedRedirectTests()

  registerSupersedingShellRedirectTests()
})

describe('guard redirect chains', () => {
  beforeEach(resetApp)
  afterEach(() => jest.useRealTimers())

  it(
    'given a rejected activation and a redirect, follows the redirect for an own navigation',
    testGivenARejectedActivationAndARedirect15
  )

  it('given a destination that denies, then cancels the redirect', testGivenADestinationThatDeniesThenCancels16)

  it('given cyclic redirects, then keeps the original location', testGivenCyclicRedirectsThenKeepsTheOriginal17)

  it(
    'given an endless chain of different redirects, then reports a denial',
    testGivenAnEndlessChainOfDifferentRedirects18
  )
})
