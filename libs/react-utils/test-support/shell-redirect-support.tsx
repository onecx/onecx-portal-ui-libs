import { mockListeners } from './guard-transport-mocks'
import { render } from '@testing-library/react'
import type { Context } from 'react'
import type { ReplaySubject } from 'rxjs'
import type { MfeInfo } from '@onecx/integration-interface'
import { useLocation, useNavigate } from 'react-router'
import { AppStateContext } from '@onecx/react-integration-interface'
import { SyncedRouterProvider } from '@onecx/react-webcomponents'
import { GuardsConnector, useCanDeactivate, type CanActivateGuardRegistration } from '../src/lib/guards/connector'
import { createSampleMfe } from './sample-mfe'
import { publishShellLocation, resetBrowserLocation } from './browser-location'

let mockAnswer: ((request: { url: string }) => Promise<boolean>) | undefined
jest.mock('@onecx/accelerator', () => ({
  ...jest.requireActual('@onecx/accelerator'),
  Gatherer: class {
    constructor(_name: string, _version: number, answer: typeof mockAnswer) {
      mockAnswer = answer
    }
    gather() {
      return Promise.resolve([true])
    }
    destroy() {
      mockAnswer = undefined
    }
  },
}))

export const base = '/app/sample-app'
const MockAppStateContext = AppStateContext as unknown as Context<{ currentMfe$: ReplaySubject<MfeInfo> }>
let allowLeave = true
let denySyncLeave = false

function Page() {
  const location = useLocation()
  const navigate = useNavigate()
  useCanDeactivate(({ mode }) => allowLeave && !(denySyncLeave && mode === 'routerSync'))
  return (
    <>
      <output data-testid="location">
        {location.pathname}
        {location.search}
        {location.hash}
      </output>
      <button onClick={() => navigate(`${base}/other`)}>Other</button>
    </>
  )
}

export function renderApp(guards: readonly CanActivateGuardRegistration[]) {
  const currentMfe$ = createSampleMfe('sample-app')
  return render(
    <MockAppStateContext.Provider value={{ currentMfe$ }}>
      <SyncedRouterProvider entrypoint="app">
        <GuardsConnector canActivateGuards={guards}>
          <Page />
        </GuardsConnector>
      </SyncedRouterProvider>
    </MockAppStateContext.Provider>
  )
}

export function renderRemote(guards: readonly CanActivateGuardRegistration[]) {
  return render(
    <SyncedRouterProvider entrypoint="remote">
      <GuardsConnector canActivateGuards={guards}>
        <Page />
      </GuardsConnector>
    </SyncedRouterProvider>
  )
}

export function follow(url: string) {
  publishShellLocation({ path: url, url: 'sample-app', listeners: mockListeners })
}

export function checkOtherApp(url: string): Promise<boolean> | undefined {
  return mockAnswer?.({ url })
}

export function denyLeaving(): void {
  allowLeave = false
}

export function denySyncLeaving(): void {
  denySyncLeave = true
}

export function pendingGuard<T>() {
  let finish: (result: T) => void = () => undefined
  const guard = jest.fn(
    () =>
      new Promise<T>((resolve) => {
        finish = resolve
      })
  )
  return { guard, finish: (result: T) => finish(result) }
}

export function resetShellRedirects(): void {
  mockListeners.length = 0
  allowLeave = true
  denySyncLeave = false
  resetBrowserLocation(base)
}
