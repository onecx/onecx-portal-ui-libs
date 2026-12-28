import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { MemoryRouter, Route, Routes, useLocation, useNavigate, type RouteObject } from 'react-router'
import { GUARD_MODE } from '../model/guard-navigation.model'
import type { SyncedActivateContext } from './guards-registry'
import { GuardsConnector } from './guards-connector'

jest.mock('react-router', () => {
  const { TextDecoder, TextEncoder } = jest.requireActual<typeof import('node:util')>('node:util')
  Object.assign(globalThis, { TextDecoder, TextEncoder })
  return jest.requireActual('react-router')
})

let mockCheck: (request: { url: string }) => Promise<boolean>
let mockNavigate: (request: {
  from: ReturnType<typeof useLocation>
  to: ReturnType<typeof useLocation>
}) => Promise<boolean>
jest.mock('@onecx/accelerator', () => ({
  ...jest.requireActual('@onecx/accelerator'),
  Gatherer: class {
    constructor(_name: string, _version: number, answer: typeof mockCheck) {
      mockCheck = answer
    }
    gather() {
      return Promise.resolve([])
    }
    destroy() {
      return undefined
    }
  },
}))

jest.mock('@onecx/react-webcomponents', () => {
  const navigation = {
    entrypoint: 'remote',
    appBasePath: '/app',
    toAbsoluteUrl: (url: string) => `/app/${url}`,
    toDeploymentRelativeUrl: (url: string) => url,
    registerNavigationGuard: (guard: typeof mockNavigate) => {
      mockNavigate = guard
      return () => undefined
    },
    subscribeLocationChanges: () => () => undefined,
  }
  return { useSyncedNavigation: () => navigation }
})

function OrderNavigation() {
  const location = useLocation()
  const navigate = useNavigate()
  const open = async () => {
    const to = { ...location, pathname: '/app/teams/7/orders/42' }
    if (await mockNavigate({ from: location, to })) navigate(to.pathname)
  }
  return (
    <>
      <button onClick={open}>Open order</button>
      <output data-testid="location">{location.pathname}</output>
    </>
  )
}

function Navigation() {
  return (
    <>
      <OrderNavigation />
      <Routes>
        <Route path="/app/teams/:team/orders/:id" element={<p>Order page</p>} />
      </Routes>
    </>
  )
}

function NestedRoutesApp() {
  return (
    <>
      <OrderNavigation />
      <Routes>
        <Route path="/app/teams/:team/*" element={<NestedOrders />} />
      </Routes>
    </>
  )
}

function NestedOrders() {
  return (
    <Routes>
      <Route path="orders/:id" element={<p>Nested order page</p>} />
    </Routes>
  )
}

function renderGuardedRoutes(routes: RouteObject[], content: ReactNode = <Navigation />) {
  return render(
    <MemoryRouter initialEntries={['/app/home']}>
      <GuardsConnector canActivateGuards={[{ routes, basename: (base) => base ?? '/app' }]}>{content}</GuardsConnector>
    </MemoryRouter>
  )
}

function routeTree(
  parent: (context: SyncedActivateContext) => boolean,
  destination: (context: SyncedActivateContext) => Promise<boolean>
): RouteObject[] {
  return [
    {
      id: 'team',
      path: 'teams/:team',
      handle: { onecx: { canActivateChild: parent }, title: 'Team' },
      children: [{ id: 'order', path: 'orders/:id', handle: { onecx: { canActivate: destination }, title: 'Order' } }],
    },
  ]
}

const testGivenAnUnmountedDestinationWhenItsGuard1 = async () => {
  const parent = jest.fn(() => true)
  const destination = jest.fn(async () => false)
  renderGuardedRoutes(routeTree(parent, destination))

  fireEvent.click(screen.getByText('Open order'))

  await waitFor(() => expect(destination).toHaveBeenCalled())
  expect(screen.queryByText('Order page')).not.toBeInTheDocument()
  expect(screen.getByTestId('location')).toHaveTextContent('/app/home')
  expect(parent).toHaveBeenCalledWith(
    expect.objectContaining({
      mode: GUARD_MODE.NAVIGATION_REQUESTED,
      params: { team: '7', id: '42' },
      route: expect.objectContaining({
        match: expect.objectContaining({ route: expect.objectContaining({ id: 'team' }) }),
      }),
    })
  )
  expect(destination).toHaveBeenCalledWith(
    expect.objectContaining({
      route: expect.objectContaining({
        match: expect.objectContaining({ route: expect.objectContaining({ id: 'order' }) }),
      }),
    })
  )
}

const testGivenAGuardedBranchWhenAnotherApp2 = async () => {
  const parent = jest.fn(() => true)
  const destination = jest.fn(async () => false)
  renderGuardedRoutes(routeTree(parent, destination))

  await expect(mockCheck({ url: 'teams/7/orders/42' })).resolves.toBe(false)
  await expect(mockCheck({ url: 'teams/7/orders/42' })).resolves.toBe(false)
  await expect(mockCheck({ url: 'elsewhere' })).resolves.toBe(true)

  expect(parent).toHaveBeenCalledTimes(2)
  expect(destination).toHaveBeenCalledTimes(2)
  expect(destination).toHaveBeenCalledWith(expect.objectContaining({ mode: GUARD_MODE.GUARD_CHECK }))
  expect(screen.getByTestId('location')).toHaveTextContent('/app/home')
}

const testGivenAsynchronouslyAllowedRoutePoliciesWhenNavigating3 = async () => {
  renderGuardedRoutes(
    routeTree(
      () => true,
      async () => true
    )
  )

  fireEvent.click(screen.getByText('Open order'))

  expect(await screen.findByText('Order page')).toBeInTheDocument()
}

const testGivenAParentDeniesWhenNavigatingTo4 = async () => {
  const destination = jest.fn(async () => true)
  renderGuardedRoutes(routeTree(() => false, destination))

  fireEvent.click(screen.getByText('Open order'))

  await waitFor(() => expect(destination).toHaveBeenCalled())
  expect(screen.getByTestId('location')).toHaveTextContent('/app/home')
  expect(screen.queryByText('Order page')).not.toBeInTheDocument()
}

const testGivenAGuardedLazyDestinationWhenAnother5 = async () => {
  const guard = jest.fn(() => false)
  const lazy = jest.fn(async () => ({ handle: { onecx: { canActivate: guard } } }))
  renderGuardedRoutes([{ path: 'teams/:team/orders/:id', lazy }])

  await expect(mockCheck({ url: 'teams/7/orders/42' })).resolves.toBe(false)
  await expect(mockCheck({ url: 'teams/7/orders/42' })).resolves.toBe(false)

  expect(lazy).toHaveBeenCalledTimes(1)
  expect(guard).toHaveBeenCalledTimes(2)
  expect(screen.getByTestId('location')).toHaveTextContent('/app/home')
}

const testGivenAnUnguardedLazyDestinationWhenNavigating6 = async () => {
  const lazy = jest.fn(async () => ({ Component: () => null }))
  renderGuardedRoutes([{ path: 'teams/:team/orders/:id', lazy }])

  fireEvent.click(screen.getByText('Open order'))

  expect(await screen.findByText('Order page')).toBeInTheDocument()
  expect(lazy).toHaveBeenCalledTimes(1)
}

const testGivenSeparateNestedRoutesAndAComplete7 = async () => {
  const guard = jest.fn(async () => false)
  renderGuardedRoutes(
    [
      {
        path: 'teams/:team/*',
        children: [{ path: 'orders/:id', handle: { onecx: { canActivate: guard } } }],
      },
    ],
    <NestedRoutesApp />
  )

  fireEvent.click(screen.getByText('Open order'))
  await waitFor(() => expect(guard).toHaveBeenCalled())
  await expect(mockCheck({ url: 'teams/7/orders/42' })).resolves.toBe(false)

  expect(guard).toHaveBeenCalledWith(expect.objectContaining({ params: expect.objectContaining({ id: '42' }) }))
  expect(screen.queryByText('Nested order page')).not.toBeInTheDocument()
  expect(screen.getByTestId('location')).toHaveTextContent('/app/home')
}

const testGivenSeparateNestedRoutesAndAnAllowing8 = async () => {
  renderGuardedRoutes(
    [
      {
        path: 'teams/:team/*',
        children: [{ path: 'orders/:id', handle: { onecx: { canActivate: () => true } } }],
      },
    ],
    <NestedRoutesApp />
  )

  fireEvent.click(screen.getByText('Open order'))

  expect(await screen.findByText('Nested order page')).toBeInTheDocument()
}

describe('route-aware activation of own navigations with GuardsConnector', () => {
  it(
    'given an unmounted destination, when its guard denies own navigation, then the parent and destination see the target',
    testGivenAnUnmountedDestinationWhenItsGuard1
  )

  it(
    'given asynchronously allowed route policies, when navigating, then the destination renders',
    testGivenAsynchronouslyAllowedRoutePoliciesWhenNavigating3
  )

  it(
    'given a parent denies, when navigating to an allowed descendant, then the destination stays unmounted',
    testGivenAParentDeniesWhenNavigatingTo4
  )

  it(
    'given an unguarded lazy destination, when navigating, then its metadata resolves and the page renders',
    testGivenAnUnguardedLazyDestinationWhenNavigating6
  )
})

describe('route-aware activation of nested Routes and cross-app checks with GuardsConnector', () => {
  it(
    'given a guarded branch, when another app repeats a check, then policies rerun without navigation',
    testGivenAGuardedBranchWhenAnotherApp2
  )

  it(
    'given a guarded lazy destination, when another app repeats a check, then it denies without navigating',
    testGivenAGuardedLazyDestinationWhenAnother5
  )

  it(
    'given separate nested Routes and a complete policy tree, when a destination denies, then it stays unmounted',
    testGivenSeparateNestedRoutesAndAComplete7
  )

  it(
    'given separate nested Routes and an allowing policy, when navigating, then the nested destination renders',
    testGivenSeparateNestedRoutesAndAnAllowing8
  )
})
