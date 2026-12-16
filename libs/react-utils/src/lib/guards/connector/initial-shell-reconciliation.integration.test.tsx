import { mockEvents, mockListeners } from '../../../../test-support/initial-gate-mocks'
import { act, render, screen, waitFor } from '@testing-library/react'
import { useInsertionEffect, type Context } from 'react'
import { useLocation } from 'react-router'
import type { ReplaySubject } from 'rxjs'
import type { MfeInfo } from '@onecx/integration-interface'
import { AppStateContext } from '@onecx/react-integration-interface'
import { SyncedRouterProvider, useSyncedNavigation } from '@onecx/react-webcomponents'
import { GuardsConnector } from './guards-connector'
import type { CanActivateGuardRegistration } from './can-activate-registration.model'
import { createSampleMfe } from '../../../../test-support/sample-mfe'
import { publishShellLocation, resetBrowserLocation } from '../../../../test-support/browser-location'

const base = '/app/sample'
const initial = `${base}/start`
const intermediate = `${base}/intermediate`
const login = `${base}/login`
const MockContext = AppStateContext as unknown as Context<{ currentMfe$: ReplaySubject<MfeInfo> }>
const mockRequests: string[] = []
let mockRequestSeen: () => void = () => undefined

function RequestProbe() {
  const navigation = useSyncedNavigation()
  useInsertionEffect(
    () =>
      navigation.subscribeShellLocationRequests?.((location) => {
        mockRequests.push(location.pathname)
        mockRequestSeen()
      }),
    [navigation]
  )
  return null
}

function Page() {
  return <output data-testid="page">{useLocation().pathname}</output>
}

function renderGate(guards: readonly CanActivateGuardRegistration[]) {
  const currentMfe$ = createSampleMfe('sample')
  return render(
    <MockContext.Provider value={{ currentMfe$ }}>
      <SyncedRouterProvider entrypoint="app">
        <RequestProbe />
        <GuardsConnector canActivateGuards={guards}>
          <Page />
        </GuardsConnector>
      </SyncedRouterProvider>
    </MockContext.Provider>
  )
}

async function coalesceShellChanges(requestSeen: Promise<void>, finishLogin: (allowed: boolean) => void) {
  jest.useFakeTimers()
  try {
    await act(async () => {
      window.history.pushState({}, '', intermediate)
      mockListeners[0]({ url: 'sample/intermediate', isFirst: false })
      finishLogin(true)
      await requestSeen
      window.history.pushState({}, '', initial)
      mockListeners[0]({ url: 'sample/start', isFirst: false })
      jest.runOnlyPendingTimers()
    })
  } finally {
    jest.useRealTimers()
  }
}

function followShell(path: string, url: string) {
  publishShellLocation({ path, url, listeners: mockListeners })
}

async function revisitRejectedShellTarget(other: string, otherGuard: () => Promise<boolean>) {
  followShell(other, 'sample/other')
  await waitFor(() => expect(otherGuard).toHaveBeenCalled())
  followShell(intermediate, 'sample/intermediate')
  await waitFor(() => expect(mockEvents).toEqual([{ type: 'revertNavigation' }, { type: 'revertNavigation' }]))
  expect(screen.queryByTestId('page')).not.toBeInTheDocument()
}

const testGivenCoalescedShellChangesReturnToThe1 = async () => {
  let finishLogin: (allowed: boolean) => void = () => undefined
  const loginGuard = jest
    .fn()
    .mockImplementationOnce(
      () =>
        new Promise<boolean>((resolve) => {
          finishLogin = resolve
        })
    )
    .mockResolvedValue(true)
  renderGate([
    { path: initial, guard: () => ({ redirectTo: login }) },
    { path: login, guard: loginGuard },
  ])
  await waitFor(() => expect(loginGuard).toHaveBeenCalled())

  const requestSeen = new Promise<void>((resolve) => {
    mockRequestSeen = resolve
  })
  await coalesceShellChanges(requestSeen, finishLogin)
  expect(mockRequests).toContain(intermediate)
  expect(await screen.findByTestId('page')).toHaveTextContent(login)
  expect(window.location.pathname).toBe(login)
}

function createRejectingGuardWithPendingDuplicate() {
  let finishDuplicate: (result: { redirectTo: string }) => void = () => undefined
  const guard = jest
    .fn()
    .mockResolvedValueOnce({ redirectTo: '/outside/login' })
    .mockImplementationOnce(
      () =>
        new Promise<{ redirectTo: string }>((resolve) => {
          finishDuplicate = resolve
        })
    )
    .mockResolvedValue({ redirectTo: '/outside/login' })
  return { guard, finishDuplicate: (result: { redirectTo: string }) => finishDuplicate(result) }
}

const testGivenDuplicateRejectedShellNotificationsRequestsOne2 = async () => {
  const initialGuard = jest.fn(() => new Promise<boolean>(() => undefined))
  const { guard: rejected, finishDuplicate } = createRejectingGuardWithPendingDuplicate()
  const otherGuard = jest.fn(() => new Promise<boolean>(() => undefined))
  const other = `${base}/other`
  renderGate([
    { path: initial, guard: initialGuard },
    { path: intermediate, guard: rejected },
    { path: other, guard: otherGuard },
  ])
  await waitFor(() => expect(initialGuard).toHaveBeenCalled())
  followShell(intermediate, 'sample/intermediate')
  await waitFor(() => expect(mockEvents).toEqual([{ type: 'revertNavigation' }]))
  act(() => mockListeners[0]({ url: 'sample/intermediate', isFirst: false }))
  await waitFor(() => expect(rejected).toHaveBeenCalledTimes(2))
  await act(async () => finishDuplicate({ redirectTo: '/outside/login' }))
  expect(mockEvents).toEqual([{ type: 'revertNavigation' }])
  await revisitRejectedShellTarget(other, otherGuard)
}

describe('initial gate Shell reconciliation', () => {
  beforeEach(() => {
    mockListeners.length = 0
    mockEvents.length = 0
    mockRequests.length = 0
    mockRequestSeen = () => undefined
    resetBrowserLocation(initial)
  })

  it(
    'given coalesced Shell changes return to the applied URL, rechecks and admits the initial gate',
    testGivenCoalescedShellChangesReturnToThe1
  )

  it(
    'given duplicate rejected Shell notifications, requests one revert until the target changes',
    testGivenDuplicateRejectedShellNotificationsRequestsOne2
  )
})
