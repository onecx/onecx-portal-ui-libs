import {
  mockEvents as mockEventsPublished,
  mockListeners as mockLocationListeners,
} from '../../../../test-support/guard-transport-mocks'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { Suspense, createContext, useLayoutEffect, type ReactNode } from 'react'
import { createSampleMfe } from '../../../../test-support/sample-mfe'
import { resetBrowserLocation } from '../../../../test-support/browser-location'
import { GUARD_MODE } from '../model/guard-navigation.model'
import type { CanActivateGuardRegistration } from './can-activate-registration.model'
import type { SyncedActivateContext, SyncedCanActivateGuard } from './guards-registry'

let mockAnswerGuardCheck: ((request: { url: string }) => Promise<boolean>) | undefined
jest.mock('@onecx/accelerator', () => ({
  ...jest.requireActual('@onecx/accelerator'),
  Gatherer: class {
    constructor(_name: string, _version: number, callback: (request: { url: string }) => Promise<boolean>) {
      mockAnswerGuardCheck = callback
    }
    gather() {
      return Promise.resolve([])
    }
    destroy() {
      mockAnswerGuardCheck = undefined
    }
  },
}))
const { useLocation, useNavigate } = jest.requireMock<typeof import('react-router')>('react-router')
const { AppStateContext } = jest.requireMock<{
  AppStateContext: ReturnType<typeof createContext>
}>('@onecx/react-integration-interface')
const { SyncedRouterProvider } =
  jest.requireActual<typeof import('@onecx/react-webcomponents')>('@onecx/react-webcomponents')
const { GuardsConnector } = jest.requireActual<typeof import('./guards-connector')>('./guards-connector')
const { CanActivateRegistration } =
  jest.requireActual<typeof import('./can-activate-registration')>('./can-activate-registration')
const appBase = '/app/sample-app'
const protectedPath = `${appBase}/details/42`
const neverLoads = new Promise<never>(() => undefined)
function RegisteredApp({ guard }: Readonly<{ guard: SyncedCanActivateGuard }>) {
  const location = useLocation()
  const navigate = useNavigate()
  return (
    <>
      <CanActivateRegistration path={[`${appBase}/details/:id`]} guard={guard} />
      <button onClick={() => navigate(protectedPath)}>Open guarded details</button>
      {location.pathname === protectedPath && <output data-testid="destination">Destination rendered</output>}
    </>
  )
}

function renderApp(guard: SyncedCanActivateGuard) {
  return renderAppWithChildren(<RegisteredApp guard={guard} />)
}

function SuspendedRoute(): never {
  throw neverLoads
}

function SuspendedGuardApp() {
  return (
    <Suspense fallback={<output data-testid="route-fallback">Loading route</output>}>
      <SuspendedRoute />
    </Suspense>
  )
}

function StartupNavigator() {
  const location = useLocation()
  const navigate = useNavigate()
  useLayoutEffect(() => {
    void navigate(protectedPath)
  }, [navigate])
  return <output data-testid="startup-location">{location.pathname}</output>
}

function renderAppWithChildren(
  children: ReactNode,
  initialPath = appBase,
  options: { canActivateGuards?: readonly CanActivateGuardRegistration[]; entrypoint?: 'app' | 'remote' } = {}
) {
  window.history.replaceState({}, '', initialPath)
  const currentMfe$ = createSampleMfe('sample-app')
  return render(
    <AppStateContext.Provider value={{ currentMfe$ }}>
      <SyncedRouterProvider entrypoint={options.entrypoint ?? 'app'}>
        <GuardsConnector canActivateGuards={options.canActivateGuards}>{children}</GuardsConnector>
      </SyncedRouterProvider>
    </AppStateContext.Provider>
  )
}

function resetRegistrationTest() {
  mockLocationListeners.length = 0
  mockEventsPublished.length = 0
  resetBrowserLocation(appBase)
}

const testGivenARegisteredGuardDeniesWhenNavigating1 = async () => {
  const guard = jest.fn(async () => false)
  renderApp(guard)

  fireEvent.click(await screen.findByText('Open guarded details'))

  await waitFor(() =>
    expect(guard).toHaveBeenCalledWith(
      expect.objectContaining({ params: { id: '42' }, mode: GUARD_MODE.NAVIGATION_REQUESTED })
    )
  )
  expect(screen.queryByTestId('destination')).not.toBeInTheDocument()
  expect(window.location.pathname).toBe(appBase)
}

const testGivenARegisteredGuardAsynchronouslyAllowsWhen2 = async () => {
  const guard = jest.fn(async () => {
    await Promise.resolve()
    return true
  })
  renderApp(guard)

  fireEvent.click(await screen.findByText('Open guarded details'))

  expect(await screen.findByTestId('destination')).toBeInTheDocument()
  expect(guard).toHaveBeenCalledWith(
    expect.objectContaining({ params: { id: '42' }, mode: GUARD_MODE.NAVIGATION_REQUESTED })
  )
}

const testGivenASuspendedRouteAndStaticGuard3 = async () => {
  const guard = jest.fn(async ({ mode }: SyncedActivateContext) => mode === GUARD_MODE.INITIAL_ROUTER_SYNC)
  renderAppWithChildren(<SuspendedGuardApp />, protectedPath, {
    canActivateGuards: [{ path: (appBasePath) => `${appBasePath}/details/:id`, guard }],
  })

  expect(await screen.findByTestId('route-fallback')).toBeInTheDocument()
  expect(mockEventsPublished).toEqual([])
  await expect(mockAnswerGuardCheck?.({ url: 'sample-app/details/42' })).resolves.toBe(false)

  expect(guard).toHaveBeenCalledWith(
    expect.objectContaining({ mode: GUARD_MODE.INITIAL_ROUTER_SYNC, params: { id: '42' } })
  )
  expect(guard).toHaveBeenCalledWith(expect.objectContaining({ mode: GUARD_MODE.GUARD_CHECK, params: { id: '42' } }))
  expect(window.location.pathname).toBe(protectedPath)
}

const testGivenAStaticGuardWhenADescendant4 = async () => {
  const guard = jest.fn(async () => false)
  renderAppWithChildren(<StartupNavigator />, appBase, {
    canActivateGuards: [{ path: `${appBase}/details/:id`, guard }],
  })
  await waitFor(() =>
    expect(guard).toHaveBeenCalledWith(
      expect.objectContaining({ params: { id: '42' }, mode: GUARD_MODE.NAVIGATION_REQUESTED })
    )
  )
  expect(screen.getByTestId('startup-location').textContent).toBe(appBase)
}

const testGivenARemoteWithoutAppBasePathWhenA5 = async () => {
  const guard = jest.fn(async () => false)
  const pathFactory = jest.fn((appBasePath: string | undefined) =>
    appBasePath ? `${appBasePath}/details/:id` : `${appBase}/details/:id`
  )
  renderAppWithChildren(<SuspendedGuardApp />, appBase, {
    canActivateGuards: [{ path: pathFactory, guard }],
    entrypoint: 'remote',
  })

  await expect(mockAnswerGuardCheck?.({ url: 'sample-app/details/42' })).resolves.toBe(false)

  expect(pathFactory).toHaveBeenCalledWith(undefined)
  expect(guard).toHaveBeenCalledWith(expect.objectContaining({ mode: GUARD_MODE.GUARD_CHECK, params: { id: '42' } }))
}

const testGivenAThrowingPathFactoryWhenAnother6 = async () => {
  const guard = jest.fn(async () => true)
  const pathFactory = jest.fn(() => {
    throw new Error('app base path is unavailable')
  })
  renderAppWithChildren(<SuspendedGuardApp />, appBase, {
    canActivateGuards: [{ path: pathFactory, guard }],
    entrypoint: 'remote',
  })

  await expect(mockAnswerGuardCheck?.({ url: 'sample-app/details/42' })).resolves.toBe(false)

  expect(pathFactory).toHaveBeenCalled()
  expect(guard).not.toHaveBeenCalled()
  expect(window.location.pathname).toBe(appBase)
}

describe('CanActivateRegistration with SyncedRouterProvider navigation', () => {
  beforeEach(resetRegistrationTest)

  it(
    'given a registered guard denies, when navigating to its destination, then keeps it unmounted',
    testGivenARegisteredGuardDeniesWhenNavigating1
  )

  it(
    'given a registered guard asynchronously allows, when navigating, then renders the destination',
    testGivenARegisteredGuardAsynchronouslyAllowsWhen2
  )

  it(
    'given a static guard, when a descendant layout effect navigates, then denies before location changes',
    testGivenAStaticGuardWhenADescendant4
  )
})

describe('CanActivateRegistration with SyncedRouterProvider guard checks', () => {
  beforeEach(resetRegistrationTest)

  it(
    'given a suspended route and static guard, when initial and cross-app checks run, then evaluates both',
    testGivenASuspendedRouteAndStaticGuard3
  )

  it(
    'given a remote without appBasePath, when a factory provides an absolute fallback, then checks the target',
    testGivenARemoteWithoutAppBasePathWhenA5
  )

  it(
    'given a throwing path factory, when another app checks, then receives a deny verdict',
    testGivenAThrowingPathFactoryWhenAnother6
  )
})
