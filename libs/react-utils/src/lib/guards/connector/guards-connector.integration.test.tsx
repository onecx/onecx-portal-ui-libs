import {
  mockEvents as mockEventsPublished,
  mockListeners as mockLocationListeners,
} from '../../../../test-support/guard-transport-mocks'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createContext, type ReactNode } from 'react'
import { createSampleMfe } from '../../../../test-support/sample-mfe'
import { resetBrowserLocation } from '../../../../test-support/browser-location'
import type { CanActivateGuardRegistration } from './can-activate-registration.model'

// End-to-end check of the contract between the real SyncedRouterProvider (@onecx/react-webcomponents) and the
// real GuardsConnector: only the transports (topics and the accelerator Gatherer) are mocked.

let mockGatherAnswers: boolean[] | Error = []
let mockAnswerGuardCheck: ((request: { url: string }) => Promise<boolean>) | undefined
jest.mock('@onecx/accelerator', () => ({
  ...jest.requireActual('@onecx/accelerator'),
  Gatherer: class {
    constructor(_name: string, _version: number, callback: (request: { url: string }) => Promise<boolean>) {
      mockAnswerGuardCheck = callback
    }
    gather() {
      if (mockGatherAnswers instanceof Error) return Promise.reject(mockGatherAnswers)
      return Promise.resolve(mockGatherAnswers)
    }
    destroy() {
      mockAnswerGuardCheck = undefined
    }
  },
}))

/* eslint-disable @typescript-eslint/no-require-imports */
const { useLocation, useNavigate } = require('react-router') as typeof import('react-router')
const { AppStateContext } = require('@onecx/react-integration-interface') as {
  AppStateContext: ReturnType<typeof createContext>
}
const { SyncedRouterProvider } = require('@onecx/react-webcomponents') as typeof import('@onecx/react-webcomponents')
const { GuardsConnector } = require('./guards-connector') as typeof import('./guards-connector')
const { useCanActivate, useCanDeactivate } = require('./use-synced-guards') as typeof import('./use-synced-guards')
/* eslint-enable @typescript-eslint/no-require-imports */

const appBase = '/app/sample-app'
let allowLeave = true
let allowActivate = true
const leaveModes: string[] = []

const Page = () => {
  const location = useLocation()
  const navigate = useNavigate()
  useCanDeactivate(({ mode }) => {
    leaveModes.push(mode)
    return allowLeave
  })
  useCanActivate(`${appBase}/*`, () => allowActivate)
  return (
    <>
      <output data-testid="location">{location.pathname}</output>
      <button onClick={() => navigate(`${appBase}/details`)}>Open details</button>
    </>
  )
}

const renderApp = (children: ReactNode = <Page />, guards: readonly CanActivateGuardRegistration[] = []) => {
  const currentMfe$ = createSampleMfe('sample-app')
  return render(
    <AppStateContext.Provider value={{ currentMfe$ }}>
      <SyncedRouterProvider entrypoint="app">
        <GuardsConnector canActivateGuards={guards}>{children}</GuardsConnector>
      </SyncedRouterProvider>
    </AppStateContext.Provider>
  )
}

const testGivenAnAsyncRedirectWhenNavigatingThen1 = async () => {
  renderApp(<Page />, [
    { path: `${appBase}/details`, guard: () => Promise.resolve({ redirectTo: `${appBase}/login` }) },
  ])
  await screen.findByText('Open details')
  fireEvent.click(screen.getByText('Open details'))
  await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent(`${appBase}/login`))
  expect(window.location.pathname).toBe(`${appBase}/login`)
}

const testCancelsAnOwnNavigationWhenALocal2 = async () => {
  renderApp()
  await screen.findByText('Open details')
  const pushStateSpy = jest.spyOn(window.history, 'pushState')
  allowLeave = false

  fireEvent.click(screen.getByText('Open details'))
  await waitFor(() => expect(leaveModes).toEqual(['navigationRequested']))
  expect(pushStateSpy).not.toHaveBeenCalled()
  expect(screen.getByTestId('location').textContent).toBe(appBase)

  allowLeave = true
  fireEvent.click(screen.getByText('Open details'))
  await waitFor(() => expect(screen.getByTestId('location').textContent).toBe(`${appBase}/details`))
  expect(window.location.pathname).toBe(`${appBase}/details`)
  pushStateSpy.mockRestore()
}

const testCancelsAnOwnNavigationWhenAnotherApp3 = async () => {
  renderApp()
  await screen.findByText('Open details')
  mockGatherAnswers = [true, false]
  const pushStateSpy = jest.spyOn(window.history, 'pushState')

  fireEvent.click(screen.getByText('Open details'))
  await act(() => new Promise((resolve) => setTimeout(resolve, 10)))

  expect(pushStateSpy).not.toHaveBeenCalled()
  expect(leaveModes).toEqual([])
  expect(screen.getByTestId('location').textContent).toBe(appBase)
  pushStateSpy.mockRestore()
}

const testCancelsAnOwnNavigationWhenGatheringFails4 = async () => {
  renderApp()
  await screen.findByText('Open details')
  mockGatherAnswers = new Error('gather failed')
  const pushStateSpy = jest.spyOn(window.history, 'pushState')

  fireEvent.click(screen.getByText('Open details'))
  await act(() => new Promise((resolve) => setTimeout(resolve, 10)))

  expect(pushStateSpy).not.toHaveBeenCalled()
  expect(screen.getByTestId('location').textContent).toBe(appBase)
  pushStateSpy.mockRestore()
}

const testAnswersAnotherAppSGuardCheckFrom5 = async () => {
  renderApp()
  await screen.findByText('Open details')
  const pushStateSpy = jest.spyOn(window.history, 'pushState')
  const replaceStateSpy = jest.spyOn(window.history, 'replaceState')

  allowLeave = false
  await expect(mockAnswerGuardCheck?.({ url: '/other-app/page' })).resolves.toBe(false)
  allowLeave = true
  await expect(mockAnswerGuardCheck?.({ url: '/other-app/page' })).resolves.toBe(true)

  expect(leaveModes).toEqual(['guardCheck', 'guardCheck'])
  expect(pushStateSpy).not.toHaveBeenCalled()
  expect(replaceStateSpy).not.toHaveBeenCalled()
  expect(screen.getByTestId('location').textContent).toBe(appBase)
  pushStateSpy.mockRestore()
  replaceStateSpy.mockRestore()
}

const testRunsTheGuardsOfAShellSync6 = async () => {
  renderApp()
  await screen.findByText('Open details')
  await waitFor(() => expect(mockLocationListeners).toHaveLength(1))
  allowLeave = false

  act(() => {
    window.history.pushState({ navigationId: 2 }, '', `${appBase}/details`)
    mockLocationListeners[0]({ url: 'sample-app/details', isFirst: false })
  })

  await waitFor(() => expect(screen.getByTestId('location').textContent).toBe(`${appBase}/details`))
  expect(leaveModes).toEqual(['routerSync'])
}

const testAsksTheShellToRevertTheInitial7 = async () => {
  renderApp(<Page />, [{ path: `${appBase}/*`, guard: () => false }])

  await waitFor(() => expect(mockEventsPublished).toEqual([{ type: 'revertNavigation' }]))
}

const testAsksTheShellToRevertWhenAn8 = async () => {
  renderApp(<Page />, [{ path: `${appBase}/*`, guard: () => Promise.reject(new Error('activation failed')) }])

  await waitFor(() => expect(mockEventsPublished).toEqual([{ type: 'revertNavigation' }]))
}

const testDoesNotRevertAnInitialNavigationThe9 = async () => {
  renderApp()
  await screen.findByText('Open details')
  await act(() => new Promise((resolve) => setTimeout(resolve, 10)))

  expect(mockEventsPublished).toEqual([])
}

describe('GuardsConnector with SyncedRouterProvider', () => {
  beforeEach(() => {
    mockLocationListeners.length = 0
    mockEventsPublished.length = 0
    mockGatherAnswers = []
    allowLeave = true
    allowActivate = true
    leaveModes.length = 0
    resetBrowserLocation(appBase)
  })

  it(
    'given an async redirect, when navigating, then only renders the redirected destination',
    testGivenAnAsyncRedirectWhenNavigatingThen1
  )

  it(
    'cancels an own navigation when a local canDeactivate guard refuses, and allows it later',
    testCancelsAnOwnNavigationWhenALocal2
  )

  it('cancels an own navigation when another app refuses it', testCancelsAnOwnNavigationWhenAnotherApp3)

  it('cancels an own navigation when gathering fails', testCancelsAnOwnNavigationWhenGatheringFails4)

  it(
    "answers another app's guard check from the local guards without navigating",
    testAnswersAnotherAppSGuardCheckFrom5
  )

  it('runs the guards of a shell sync without letting them veto it', testRunsTheGuardsOfAShellSync6)

  it(
    'asks the shell to revert the initial navigation when a canActivate guard refuses it',
    testAsksTheShellToRevertTheInitial7
  )

  it('asks the shell to revert when an initial activation guard rejects', testAsksTheShellToRevertWhenAn8)

  it('does not revert an initial navigation the guards allow', testDoesNotRevertAnInitialNavigationThe9)
})
