import { createMemoryRouter, type Location, type RouteObject } from 'react-router'
import { GUARD_MODE } from '../model/guard-navigation.model'
import { GuardsRegistry } from './guards-registry'

jest.mock('react-router', () => {
  const { TextDecoder, TextEncoder } = jest.requireActual<typeof import('node:util')>('node:util')
  Object.assign(globalThis, { TextDecoder, TextEncoder })
  return jest.requireActual('react-router')
})

const location = (pathname: string): Location => ({
  pathname,
  search: '?view=full',
  hash: '#section',
  state: null,
  key: 'target',
})

const testGivenNestedAndPathlessParentsWhenAn1 = async () => {
  const parent = jest.fn(() => true)
  const layout = jest.fn(() => true)
  const index = jest.fn(() => true)
  const routes: RouteObject[] = [
    {
      path: 'teams/:team',
      handle: { onecx: { canActivateChild: parent } },
      children: [
        {
          handle: { onecx: { canActivateChild: layout } },
          children: [{ index: true, handle: { onecx: { canActivate: index } } }],
        },
      ],
    },
  ]
  const registry = new GuardsRegistry()
  registry.addRouteActivation({ routes, basename: '/app' }, () => undefined)
  const target = location('/app/teams/7')

  await expect(registry.canActivate(GUARD_MODE.GUARD_CHECK, target)).resolves.toBe(true)

  expect(parent).toHaveBeenCalledWith(
    expect.objectContaining({
      location: target,
      params: { team: '7' },
      route: expect.objectContaining({
        matches: expect.arrayContaining([expect.objectContaining({ route: routes[0] })]),
      }),
    })
  )
  expect(layout).toHaveBeenCalled()
  expect(index).toHaveBeenCalled()
}

const testGivenAParentWithBothPoliciesWhen2 = async () => {
  const own = jest.fn(() => true)
  const children = jest.fn(() => false)
  const registry = new GuardsRegistry()
  registry.addRouteActivation(
    {
      routes: [{ path: '/app/teams/:team', handle: { onecx: { canActivate: own, canActivateChild: children } } }],
    },
    () => undefined
  )

  await expect(registry.canActivate(GUARD_MODE.GUARD_CHECK, location('/app/teams/7'))).resolves.toBe(true)
  expect(own).toHaveBeenCalled()
  expect(children).not.toHaveBeenCalled()
}

const testGivenRouteAndPathGuardsTogetherWhen3 = async () => {
  const route = jest.fn(async () => true)
  const registry = new GuardsRegistry()
  registry.addRouteActivation(
    { routes: [{ path: '/app/:id', handle: { onecx: { canActivate: route } } }] },
    () => undefined
  )
  registry.addCanActivate(
    () => ['/app/:id'],
    async () => false
  )

  await expect(registry.canActivate(GUARD_MODE.NAVIGATION_REQUESTED, location('/app/42'))).resolves.toBe(false)
  expect(route).toHaveBeenCalledWith(expect.objectContaining({ params: { id: '42' } }))
}

const testGivenAnInvalidBasenameWhenARoute4 = async () => {
  const registry = new GuardsRegistry()
  registry.addRouteActivation({ routes: [], basename: (base) => `${base}/app` }, () => undefined)

  await expect(registry.canActivate(GUARD_MODE.GUARD_CHECK, location('/app/42'))).resolves.toBe(false)
}

const testGivenRouteObjectsFromADataRouter5 = async () => {
  const guard = jest.fn(() => false)
  const router = createMemoryRouter(
    [
      {
        id: 'order',
        path: '/app/orders/:id',
        handle: { title: 'Order', onecx: { canActivate: guard } },
      },
    ],
    { initialEntries: ['/app/orders/1'] }
  )
  const registry = new GuardsRegistry()
  registry.addRouteActivation({ routes: router.routes }, () => undefined)

  await expect(registry.canActivate(GUARD_MODE.GUARD_CHECK, location('/app/orders/42'))).resolves.toBe(false)
  expect(guard).toHaveBeenCalledWith(
    expect.objectContaining({
      params: { id: '42' },
      route: expect.objectContaining({
        match: expect.objectContaining({
          route: expect.objectContaining({ id: 'order', handle: expect.objectContaining({ title: 'Order' }) }),
        }),
      }),
    })
  )
  expect(router.state.location.pathname).toBe('/app/orders/1')
  router.dispose()
}

const testGivenARejectingRoutePolicyWhenIt6 = async () => {
  const registry = new GuardsRegistry()
  registry.addRouteActivation(
    {
      routes: [{ path: '/app/:id', handle: { onecx: { canActivate: () => Promise.reject(new Error('broken')) } } }],
    },
    () => undefined
  )

  await expect(registry.canActivate(GUARD_MODE.GUARD_CHECK, location('/app/42'))).resolves.toBe(false)
}

const testGivenARouteRedirectAndPathDenial7 = async () => {
  const registry = new GuardsRegistry()
  registry.addRouteActivation(
    {
      routes: [{ path: '/app/:id', handle: { onecx: { canActivate: () => ({ redirectTo: '/app/login' }) } } }],
    },
    () => undefined
  )
  registry.addCanActivate(
    () => ['/app/:id'],
    () => false
  )

  await expect(registry.canActivateWithRedirect(GUARD_MODE.INITIAL_ROUTER_SYNC, location('/app/42'))).resolves.toEqual({
    redirectTo: '/app/login',
  })
  await expect(registry.canActivate(GUARD_MODE.GUARD_CHECK, location('/app/42'))).resolves.toBe(false)
}

const testGivenAFailingRoutePolicyAndAnother8 = async () => {
  const registry = new GuardsRegistry()
  registry.addRouteActivation(
    {
      routes: [{ path: '/app/:id', lazy: () => Promise.reject(new Error('broken')) }],
    },
    () => undefined
  )
  registry.addCanActivate(
    () => ['/app/:id'],
    () => ({ redirectTo: '/app/login' })
  )

  await expect(registry.canActivateWithRedirect(GUARD_MODE.INITIAL_ROUTER_SYNC, location('/app/42'))).resolves.toBe(
    false
  )
}

const testGivenRouteAndPathRedirectsChoosesThe9 = async () => {
  const registry = new GuardsRegistry()
  registry.addRouteActivation(
    {
      routes: [{ path: '/app/:id', handle: { onecx: { canActivate: async () => ({ redirectTo: '/app/first' }) } } }],
    },
    () => undefined
  )
  registry.addCanActivate(
    () => ['/app/:id'],
    () => ({ redirectTo: '/app/second' })
  )

  await expect(registry.canActivateWithRedirect(GUARD_MODE.INITIAL_ROUTER_SYNC, location('/app/42'))).resolves.toEqual({
    redirectTo: '/app/first',
  })
}

const testGivenAProtectedSourceAndDestinationWhen10 = async () => {
  const registry = new GuardsRegistry()
  const destination = jest.fn(() => true)
  registry.addRouteCanDeactivate(
    () => '/app/projects/:id',
    () => false
  )
  registry.addRouteActivation(
    { routes: [{ path: '/app/orders/:id', handle: { onecx: { canActivate: destination } } }] },
    () => undefined
  )

  await expect(
    registry.canNavigate(GUARD_MODE.NAVIGATION_REQUESTED, location('/app/projects/1'), location('/app/orders/42'))
  ).resolves.toBe(false)
  expect(destination).toHaveBeenCalled()
}

describe('route activation policies', () => {
  it(
    'given nested and pathless parents, when an index route matches, then all inherited policies receive its branch',
    testGivenNestedAndPathlessParentsWhenAn1
  )

  it(
    'given a parent with both policies, when its own route is the target, then only its destination policy runs',
    testGivenAParentWithBothPoliciesWhen2
  )

  it(
    'given route and path guards together, when the path guard denies asynchronously, then activation is denied',
    testGivenRouteAndPathGuardsTogetherWhen3
  )

  it('given an invalid basename, when a route is checked, then it fails closed', testGivenAnInvalidBasenameWhenARoute4)

  it(
    'given route objects from a data router, when matched independently, then policy and metadata are available',
    testGivenRouteObjectsFromADataRouter5
  )

  it(
    'given a rejecting route policy, when it is checked, then it denies the route',
    testGivenARejectingRoutePolicyWhenIt6
  )

  it(
    'given a route redirect and path denial, preserves redirects only for own navigation',
    testGivenARouteRedirectAndPathDenial7
  )

  it(
    'given an unresolvable route policy and another redirect, denies rather than redirecting',
    testGivenAFailingRoutePolicyAndAnother8
  )

  it('given route and path redirects, chooses the first registered policy', testGivenRouteAndPathRedirectsChoosesThe9)

  it(
    'given a protected source and destination, when the source guard denies leaving, then navigation is denied',
    testGivenAProtectedSourceAndDestinationWhen10
  )
})
