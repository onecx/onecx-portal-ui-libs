import { act, screen, waitFor } from '@testing-library/react'
import {
  expectInitialReversion,
  initial,
  initialRedirect,
  login,
  mockEvents,
  renderApp,
  resetApp,
  setAnswers,
} from '../../../../test-support/redirect-test-support'

const testGivenAnInitialRedirectStartsDocumentNavigation1 = async (_scenario: string, error: Error) => {
  const history = jest.spyOn(window.history, 'replaceState').mockImplementation(() => {
    throw error
  })
  try {
    renderApp([
      {
        path: initial,
        guard: ({ location }) => (location.hash === '#login' ? true : { redirectTo: `${initial}#login` }),
      },
    ])

    await waitFor(() => expect(window.location.hash).toBe('#login'))
    await act(async () => {
      await Promise.resolve()
    })
    expect(mockEvents).toEqual([])
  } finally {
    history.mockRestore()
  }
}

const testGivenAStateCloningErrorAnInitial2 = async () => {
  const history = jest.spyOn(window.history, 'replaceState').mockImplementation(() => {
    throw new DOMException('state cannot be cloned', 'DataCloneError')
  })
  try {
    renderApp([initialRedirect])

    await waitFor(() => expect(mockEvents).toEqual([{ type: 'revertNavigation' }]))
    expect(window.location.pathname).toBe(initial)
    expect(screen.queryByTestId('page')).not.toBeInTheDocument()
  } finally {
    history.mockRestore()
  }
}

const testGivenAnInitialGuardFailureAlongsideA3 = async () => {
  renderApp([initialRedirect, { routes: [{ path: initial, lazy: () => Promise.reject(new Error('policy failed')) }] }])

  await expectInitialReversion()
}

const testGivenTheRedirectDestinationDeniesThenReverts4 = async () => {
  renderApp([initialRedirect, { path: login, guard: () => Promise.resolve(false) }])

  await expectInitialReversion()
}

const testGivenAnotherAppDeniesTheRedirectedNavigation5 = async () => {
  setAnswers([false])
  renderApp([initialRedirect])

  await waitFor(() => expect(mockEvents).toEqual([{ type: 'revertNavigation' }]))
  expect(screen.queryByTestId('page')).not.toBeInTheDocument()
  expect(window.location.pathname).toBe(initial)
}

const testGivenARedirectCycleThenRevertsWithout6 = async () => {
  renderApp([initialRedirect, { path: login, guard: () => ({ redirectTo: initial }) }])

  await waitFor(() => expect(mockEvents).toEqual([{ type: 'revertNavigation' }]))
  expect(screen.queryByTestId('page')).not.toBeInTheDocument()
  expect(window.location.pathname).toBe(initial)
}

describe('initial redirect history failures', () => {
  beforeEach(resetApp)
  afterEach(() => jest.useRealTimers())

  it.each<[string, Error]>([
    ['a browser security error', new DOMException('history limit reached', 'SecurityError')],
    ['an unexpected history error', new Error('history unavailable')],
  ])(
    'given %s, an initial redirect starts document navigation without reverting',
    testGivenAnInitialRedirectStartsDocumentNavigation1
  )

  it('given a state cloning error, an initial redirect is denied and reverted', testGivenAStateCloningErrorAnInitial2)

  it(
    'given an unresolvable initial activation policy alongside a redirect, then fails closed and reverts',
    testGivenAnInitialGuardFailureAlongsideA3
  )
})

describe('initial redirect destination denials', () => {
  beforeEach(resetApp)
  afterEach(() => jest.useRealTimers())

  it(
    'given the redirect destination denies, then reverts once without rendering',
    testGivenTheRedirectDestinationDeniesThenReverts4
  )

  it(
    'given another app denies the redirected navigation, then reverts the initial route',
    testGivenAnotherAppDeniesTheRedirectedNavigation5
  )

  it(
    'given a redirect cycle, then reverts without rendering a refused destination',
    testGivenARedirectCycleThenRevertsWithout6
  )
})
