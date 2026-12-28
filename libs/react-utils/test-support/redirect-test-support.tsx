import { mockEvents, mockListeners } from './guard-transport-mocks'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { StrictMode, useState, type Context } from 'react'
import { useLocation, useNavigate } from 'react-router'
import type { ReplaySubject } from 'rxjs'
import { AppStateContext } from '@onecx/react-integration-interface'
import { SyncedRouterProvider, useSyncedNavigation } from '@onecx/react-webcomponents'
import type { MfeInfo } from '@onecx/integration-interface'
import { createSampleMfe } from './sample-mfe'
import { resetBrowserLocation } from './browser-location'
import {
  GuardsConnector,
  useCanDeactivate,
  type CanActivateGuardRegistration,
  type PreRegisteredCanActivateGuard,
  type SyncedCanDeactivateGuard,
} from '../src/lib/guards/connector'

export { mockEvents, mockListeners }
let mockAnswers: boolean[] = []
let mockAnswer: ((request: { url: string }) => Promise<boolean>) | undefined
jest.mock('@onecx/accelerator', () => ({
  ...jest.requireActual('@onecx/accelerator'),
  Gatherer: class {
    constructor(_name: string, _version: number, answer: (request: { url: string }) => Promise<boolean>) {
      mockAnswer = answer
    }
    gather() {
      return Promise.resolve(mockAnswers)
    }
    destroy() {
      return undefined
    }
  },
}))

const TestAppStateContext = AppStateContext as unknown as Context<{ currentMfe$: ReplaySubject<MfeInfo> }>
export const base = '/app/sample-app'
export const initial = `${base}/private`
export const login = `${base}/login`
export const rescue = `${base}/rescue`

export function deferred() {
  let resolve!: (value: boolean) => void
  const promise = new Promise<boolean>((complete) => {
    resolve = complete
  })
  return { promise, resolve }
}

export async function expectInitialReversion() {
  await waitFor(() => expect(mockEvents).toEqual([{ type: 'revertNavigation' }]))
  expect(screen.queryByTestId('page')).not.toBeInTheDocument()
  expect(window.location.pathname).toBe(initial)
}

export async function testInitialSelfRedirect() {
  renderApp([{ path: initial, guard: () => ({ redirectTo: initial }) }])
  await expectInitialReversion()
}

async function finishSupersededRedirect(shellUrl: string, resolve: (value: boolean) => void) {
  act(() => {
    window.history.pushState({}, '', shellUrl)
    mockListeners[0]({ url: shellUrl, isFirst: false })
  })
  await act(async () => resolve(true))
  expect(window.location.pathname).toBe(shellUrl)
  await act(async () => {
    jest.runOnlyPendingTimers()
  })
  expect(window.location.pathname).toBe(shellUrl)
  expect(mockEvents).toEqual([])
}

export async function testSupersededOwnRedirect(shellUrl: string) {
  const verdict = deferred()
  const guard = jest.fn(async () => {
    await verdict.promise
    return { redirectTo: `${base}/destination` }
  })
  renderApp([{ path: login, guard }])
  await screen.findByTestId('page')
  fireEvent.click(screen.getByText('Navigate to login'))
  await waitFor(() => expect(guard).toHaveBeenCalled())
  jest.useFakeTimers()
  await finishSupersededRedirect(shellUrl, verdict.resolve)
}

export async function testSupersededInitialRedirect(shellUrl: string) {
  jest.useFakeTimers()
  const verdict = deferred()
  const guard = jest.fn(() => verdict.promise)
  renderApp([initialRedirect, { path: login, guard }])
  await waitFor(() => expect(guard).toHaveBeenCalled())
  await finishSupersededRedirect(shellUrl, verdict.resolve)
}

function Page({ deactivate }: Readonly<{ deactivate?: SyncedCanDeactivateGuard }>) {
  useCanDeactivate(deactivate ?? (() => true))
  return <output data-testid="page">{useLocation().pathname}</output>
}

function ExternalNavigation() {
  const navigate = useNavigate()
  const { replaceWithResult } = useSyncedNavigation()
  const [outcome, setOutcome] = useState('')
  return (
    <>
      <button onClick={() => navigate(rescue)}>Navigate elsewhere</button>
      <button onClick={() => navigate(login)}>Navigate to login</button>
      <button
        onClick={() => {
          void replaceWithResult?.(login).then(setOutcome)
        }}
      >
        Track navigation
      </button>
      <output data-testid="navigation-outcome">{outcome}</output>
    </>
  )
}

export function renderApp(
  guards: readonly PreRegisteredCanActivateGuard[],
  options: { deactivate?: SyncedCanDeactivateGuard; entrypoint?: 'app' | 'remote' } = {}
) {
  const currentMfe$ = createSampleMfe('sample-app')
  return render(
    <StrictMode>
      <TestAppStateContext.Provider value={{ currentMfe$ }}>
        <SyncedRouterProvider entrypoint={options.entrypoint ?? 'app'}>
          <ExternalNavigation />
          <GuardsConnector canActivateGuards={guards}>
            <Page deactivate={options.deactivate} />
          </GuardsConnector>
        </SyncedRouterProvider>
      </TestAppStateContext.Provider>
    </StrictMode>
  )
}

export function setAnswers(answers: boolean[]): void {
  mockAnswers = answers
}

export function checkOtherApp(url: string): Promise<boolean> | undefined {
  return mockAnswer?.({ url })
}

export function resetApp(): void {
  mockListeners.length = 0
  mockEvents.length = 0
  mockAnswers = []
  mockAnswer = undefined
  resetBrowserLocation(initial)
}

export const initialRedirect: CanActivateGuardRegistration = {
  path: initial,
  guard: () => ({ redirectTo: login }),
}
